// core and third party libraries
import { Injectable } from '@angular/core';
import { Store, select } from '@ngrx/store';

// rxjs
import { Observable } from 'rxjs';

// states
import {
  AuthState,
  setProfile,
  requestUpdateProfile,
  updateProfile,
  getProfile,
  IProfileService
} from '@chesspark/state';

// models
import { Profile, PlanTypes } from '@chesspark/models';
import { User as FirebaseUser } from 'firebase/auth';


// services
import { ProfileRepository } from './profile.repository';
import { AvatarRepository } from './avatar.repository';
import { AppService } from '../app/app.service';
import { LanguageService, SupportedLang } from '../app/language.service';
import { EloCalculatorService } from '@chesspark/common-utils';

/**
 * Información sobre récords alcanzados en un plan por defecto
 */
export interface DefaultPlanRecordInfo {
  isNewTotalRecord: boolean;
  isNewThemeRecord: boolean;
  isNewOpeningRecord: boolean;
  newThemeRecords: string[];
  newOpeningRecord?: string;
  /** Elo total del plan después de este puzzle */
  newTotalElo: number;
  /** Puntos que sumó o restó este puzzle (negativo si bajó) */
  totalEloChange: number;
}

@Injectable({
  providedIn: 'root'
})
export class ProfileService implements IProfileService {

  private profile: Profile | null = null;

  // Observable para suscribirse al perfil desde componentes
  public profile$: Observable<Profile | null>;

  constructor(
    private store: Store<AuthState>,
    private appService: AppService,
    private profileRepository: ProfileRepository,
    private avatarRepository: AvatarRepository,
    private languageService: LanguageService,
    private eloCalculator: EloCalculatorService
  ) {
    // Inicializar el observable del perfil
    this.profile$ = this.store.pipe(select(getProfile));

    // Suscribirse internamente para mantener la propiedad profile actualizada
    this.profile$.subscribe(profile => {
      this.profile = profile;
    });
  }

  get getProfile(): Profile | null {
    return this.profile;
  }

  /** Elos */
  get eloPuzzles(): number {
    return this.profile?.eloPuzzles || 1500;
  }

  public getElosThemesByPlanType(planType: PlanTypes): { [key: string]: number } {
    // Los planes personalizados no tienen elos en el perfil
    if (planType === 'custom' || !this.profile?.elos) {
      return {};
    }

    const elos = this.profile.elos[planType as keyof typeof this.profile.elos];
    const elosObj = (elos && typeof elos === 'object' && !Array.isArray(elos)) ? elos : {};

    // se filtra solo para devolver los temas que existan en la lista de la app
    const themesList = this.appService.getThemesPuzzlesList;
    let filteredElos: { [key: string]: number } = {};

    Object.keys(elosObj).forEach(key => {
      if (themesList.find(theme => theme.value === key)) {
        filteredElos = { ...filteredElos, [key]: elosObj[key] };
      }
    });

    return filteredElos;
  }

  public getEloTotalByPlanType(planType: PlanTypes): number {
    // Los planes personalizados no tienen elos en el perfil
    if (planType === 'custom' || !this.profile?.elos) {
      return 1500;
    }

    const totalKey = `${planType}Total` as keyof typeof this.profile.elos;
    const total = this.profile.elos[totalKey];
    return (typeof total === 'number') ? total : 1500;
  }

  public getElosOpeningsByPlanType(planType: PlanTypes): { [key: string]: number } {
    // Los planes personalizados no tienen elos en el perfil
    if (planType === 'custom' || !this.profile?.elos) {
      return {};
    }

    const openingsKey = `${planType}Openings` as keyof typeof this.profile.elos;
    const openings = this.profile.elos[openingsKey];
    const openingsObj = (openings && typeof openings === 'object' && !Array.isArray(openings)) ? openings : {};
    const openingsList = this.appService.getOpeningsList;
    let filteredOpenings: { [key: string]: number } = {};

    Object.keys(openingsObj).forEach(key => {
      if (openingsList.find(opening => opening.value === key)) {
        filteredOpenings = { ...filteredOpenings, [key]: openingsObj[key] };
      }
    });

    return filteredOpenings;
  }

  // subscribe to profile
  subscribeToProfile() {
    return this.store.pipe(select(getProfile));
  }

  /**
   * Valida si el perfil existe en la BD y lo lleva al estado redux.
   * Sino existe se inicia el proceso para registrar el perfil en la BD
   *
   * @param dataAuth
   */
  async checkProfile(dataAuth: FirebaseUser) {
    const profile = await this.profileRepository.getProfile(dataAuth?.uid);
    if (profile) {
      await this.setProfile(profile);
      // Perfiles de antes de la foto: la de Google queda como foto por defecto
      // (una sola escritura; después ya viene en el perfil)
      if (!profile.photoURL && dataAuth?.photoURL) {
        this.requestUpdateProfile({ photoURL: dataAuth.photoURL });
      }
    } else {
      await this.setInitialProfile(dataAuth);
    }
  }

  // request update profile
  requestUpdateProfile(profile: Partial<Profile>) {
    if (this.profile?.uid) {
      const action = requestUpdateProfile({ profile });
      this.store.dispatch(action);
    } else if (this.profile) {
      this.profile = { ...this.profile, ...profile } as Profile;
      const action = updateProfile({ profile });
      this.store.dispatch(action);
    }
  }

  // set profile
  async setProfile(profile: Profile) {
    this.profile = profile;

    // El idioma de Firestore (perfil) siempre predomina. Al hacer setLanguage
    // también se sincroniza la variable local, de modo que cualquier idioma que
    // tuviera el invitado queda alineado con lo que viene del perfil.
    if (profile && profile.lang && this.languageService.isLanguageAvailable(profile.lang)) {
      await this.languageService.setLanguage(profile.lang as SupportedLang);
    }

    const action = setProfile({ profile });
    this.store.dispatch(action);
  }

  // clear profile
  async clearProfile() {
    this.profile = null;

    // Sin sesión: respetar el idioma persistido localmente (preferencia del
    // invitado). Si no hay ninguno guardado, se usa inglés por defecto.
    const storedLang = this.languageService.getStoredLang() ?? 'en';
    await this.languageService.setLanguage(storedLang);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const action = setProfile({ profile: null as any });
    this.store.dispatch(action);
  }

  /**
   * Update profile
   *
   * @param changes
   */
  async updateProfile(changes: Partial<Profile>): Promise<void> {
    if (this.profile) {
      this.profile = {
        ...this.profile,
        ...changes
      } as Profile;
    }
    return this.profileRepository.updateProfile(changes);
  }

  /**
   * Verifica si un nickname esta disponible o no
   *
   * @param nickname string
   */
  checkNickNameExist(_nickname: string): Promise<string[]> {
    return this.profileRepository.checkNickname(_nickname);
  }

  /** ¿El apodo está libre (o ya es de este usuario)? */
  isNicknameAvailable(nickname: string): Promise<boolean> {
    const uid = this.profile?.uid;
    if (!uid) {
      return Promise.resolve(false);
    }
    return this.profileRepository.isNicknameAvailable(nickname, uid);
  }

  /**
   * Reserva el apodo y lo pone en el perfil (Firestore + store). Falla con
   * `NicknameTakenError` si otro usuario se lo ganó.
   */
  async setNickname(nickname: string): Promise<void> {
    const uid = this.profile?.uid;
    if (!uid) {
      throw new Error('No profile');
    }
    const name = nickname.trim();
    if (name === this.profile?.name) {
      return;
    }
    await this.profileRepository.claimNickname(uid, name, this.profile?.name);
    this.store.dispatch(updateProfile({ profile: { name } }));
  }

  /**
   * Sube la foto de perfil (ya recortada con `toAvatarJpeg`), borra la que
   * había subido antes y guarda la URL nueva en el perfil.
   */
  async setPhoto(image: Blob): Promise<string> {
    const uid = this.profile?.uid;
    if (!uid) {
      throw new Error('No profile');
    }
    const photoURL = await this.avatarRepository.upload(uid, image, this.profile?.photoURL);
    await this.updateProfile({ photoURL });
    this.store.dispatch(updateProfile({ profile: { photoURL } }));
    return photoURL;
  }

  addNewNickName(_nickname: string, _uidUser: string): Promise<void> {
    return this.profileRepository.addNewNickName(_nickname, _uidUser).then(() => { }).catch(() => { throw new Error('Error al agregar nuevo nickname'); });
  }

  /**
   * Calcula y actualiza los elos de un plan por defecto (warmup, plan1, plan3, etc.)
   * Este método actualiza los elos dentro del objeto Profile.elos
   *
   * @param defaultElo elo de partida de un plan sin elo todavía (1500; Topo empieza más bajo)
   */
  calculateEloPuzzlePlan(
    puzzleElo: number,
    result: 1 | 0.5 | 0,
    planType: PlanTypes,
    themes: string[],
    openingFamily: string,
    defaultElo = 1500,
  ): DefaultPlanRecordInfo {
    // Usar Record para permitir acceso dinámico a propiedades
    const elos: Record<string, any> = this.profile?.elos ? { ...this.profile.elos } : {};
    let eloOpening = defaultElo;

    const recordInfo: DefaultPlanRecordInfo = {
      isNewTotalRecord: false,
      isNewThemeRecord: false,
      isNewOpeningRecord: false,
      newThemeRecords: [],
      newOpeningRecord: undefined,
      newTotalElo: 0,
      totalEloChange: 0
    };

    if (this.profile?.elos) {
      // Copia profunda para el planType específico, evitando la mutación directa
      elos[planType] = { ...(elos[planType] || {}) };

      if (openingFamily) {
        const openingsKey = `${planType}Openings` as keyof typeof this.profile.elos;
        const openings = this.profile.elos[openingsKey] as { [key: string]: number } | undefined;
        if (openings) {
          const currentElo = openings[openingFamily] || defaultElo;
          eloOpening = this.eloCalculator.calculateElo(currentElo, puzzleElo, result).newElo;
        }
      }
    } else {
      eloOpening = this.eloCalculator.calculateElo(defaultElo, puzzleElo, result).newElo;
    }

    // Inicializar máximos si no existen
    const maxTotalKey = `${planType}MaxTotal`;
    const maxThemesKey = `${planType}Max`;
    const maxOpeningsKey = `${planType}MaxOpenings`;

    if (!elos[maxTotalKey]) {
      const currentTotal = this.profile?.elos && (this.profile.elos as Record<string, any>)[`${planType}Total`]
        ? ((this.profile.elos as Record<string, any>)[`${planType}Total`] as number)
        : defaultElo;
      elos[maxTotalKey] = currentTotal;
    }
    if (!elos[maxThemesKey]) {
      elos[maxThemesKey] = {};
    }
    if (!elos[maxOpeningsKey]) {
      elos[maxOpeningsKey] = {};
    }

    themes.forEach(theme => {
      if (!elos[planType]) {
        elos[planType] = {}; // Crea planType si no existe
      }
      const currentThemeElo = (elos[planType] && elos[planType][theme]) || defaultElo;
      const newThemeElo = this.eloCalculator.calculateElo(currentThemeElo, puzzleElo, result).newElo;
      elos[planType][theme] = newThemeElo;

      // Verificar si es nuevo récord para este tema
      const currentMaxTheme = elos[maxThemesKey][theme];
      if (currentMaxTheme === undefined || newThemeElo > currentMaxTheme) {
        elos[maxThemesKey][theme] = newThemeElo;
        recordInfo.isNewThemeRecord = true;
        recordInfo.newThemeRecords.push(theme);
      }
    });

    // Calcular el elo total del plan, con el parámetro del perfil
    const totalKey = `${planType}Total`;
    const currentTotalElo = this.profile?.elos && (this.profile.elos as Record<string, any>)[totalKey]
      ? ((this.profile.elos as Record<string, any>)[totalKey] as number)
      : defaultElo;
    const newTotalElo = this.eloCalculator.calculateElo(currentTotalElo, puzzleElo, result).newElo;
    recordInfo.newTotalElo = newTotalElo;
    recordInfo.totalEloChange = newTotalElo - currentTotalElo;

    // Verificar si es nuevo récord total
    if (newTotalElo > elos[maxTotalKey]) {
      elos[maxTotalKey] = newTotalElo;
      recordInfo.isNewTotalRecord = true;
    }

    // Inicializa el objeto de cambios con una copia de los elos existentes para evitar la sobrescritura
    // Usamos Record para permitir acceso dinámico a propiedades
    const changes: { elos: Record<string, any> } = { elos: { ...elos } };

    // Actualiza específicamente para el tipo de plan y aperturas, haciendo merge adecuado
    changes.elos[planType] = { ...(changes.elos[planType] || {}), ...elos[planType] };

    // Actualiza el total del plan con el nuevo valor en el parámetro correspondiente al plan
    changes.elos[`${planType}Total`] = newTotalElo;

    // Actualizar máximos
    changes.elos[maxTotalKey] = elos[maxTotalKey];
    changes.elos[maxThemesKey] = { ...(changes.elos[maxThemesKey] || {}), ...elos[maxThemesKey] };

    if (openingFamily) {
      const openingsKey = `${planType}Openings`;
      changes.elos[openingsKey] = {
        ...(changes.elos[openingsKey] || {}),
        [openingFamily]: eloOpening
      };

      // Verificar si es nuevo récord para esta apertura
      const currentMaxOpening = elos[maxOpeningsKey][openingFamily];
      if (currentMaxOpening === undefined || eloOpening > currentMaxOpening) {
        elos[maxOpeningsKey][openingFamily] = eloOpening;
        recordInfo.isNewOpeningRecord = true;
        recordInfo.newOpeningRecord = openingFamily;
      }
      changes.elos[maxOpeningsKey] = { ...(changes.elos[maxOpeningsKey] || {}), ...elos[maxOpeningsKey] };
    }

    // Se actualiza el perfil con los cambios
    this.requestUpdateProfile(changes);

    return recordInfo;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async setInitialProfile(dataAuth: any) {
    const profileForSet: Profile = {
      uid: dataAuth.uid,
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      email: dataAuth.email!,
      elo: 1500,
      lang: this.languageService.getCurrentLang(),
      createAt: new Date().getTime()
    };
    // Con Google, su foto queda de entrada como foto de perfil
    if (dataAuth.photoURL) {
      profileForSet.photoURL = dataAuth.photoURL;
    }

    await this.profileRepository.createProfile(profileForSet);
    await this.setProfile(profileForSet);
  }
}
