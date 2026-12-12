import { User } from './user.model';
import { PiecesStyle, BoardStyle, AppTheme } from './ui.model';
import { StreakRecord } from './streak.model';
import { Reto333Record } from './reto333.model';

/**
 * Marcas personales de los modos que no llevan elo (Reto 333 y Racha).
 *
 * Viven dentro del perfil y no en una colección aparte: son cuatro números por
 * usuario, ya viajan con el perfil al iniciar sesión (sin lectura extra) y no
 * necesitan reglas de seguridad nuevas.
 */
export interface UserRecords {
    reto333?: Reto333Record;
    streak?: StreakRecord;
}

export interface Profile extends User {
    email: string;
    lang: string;
    pieces?: PiecesStyle;
    board?: BoardStyle;
    /** Tema de DaisyUI de toda la app. */
    theme?: AppTheme;
    /** Récords sincronizados entre dispositivos. */
    records?: UserRecords;
    /**
     * Foto de perfil: la que subió el usuario (Firebase Storage, `avatars/{uid}/…`)
     * o, si nunca subió una, la de su cuenta de Google.
     */
    photoURL?: string;
    /**
     * Ya se le mostró la ventanita de «arma tu perfil» tras iniciar sesión
     * (la completara o no); no se vuelve a abrir sola.
     */
    profileSetupSeen?: boolean;
}
