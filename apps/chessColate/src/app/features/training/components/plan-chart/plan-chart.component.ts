import { Component, OnInit, Input, AfterViewInit, ViewChild, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslocoPipe } from '@jsverse/transloco';

import { Chart, registerables } from 'chart.js';

import { Profile, Plan, PlanElos } from '@chesspark/models';

import { AppService } from '@core/app/app.service';
import { ProfileService } from '@core/account/profile.service';
import { PlansElosService } from '@features/training/services/plans-elos.service';
import { themeColor } from '@core/app/theme-colors';

@Component({
  selector: 'app-plan-chart',
  standalone: true,
  imports: [CommonModule, TranslocoPipe],
  templateUrl: './plan-chart.component.html',
  styleUrl: './plan-chart.component.scss',
})
export class PlanChartComponent implements OnInit, AfterViewInit {
  @ViewChild('themesUpCanvas', { static: false }) themesUpCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('themesDownCanvas', { static: false }) themesDownCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('openingsUpCanvas', { static: false }) openingsUpCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('openingsDownCanvas', { static: false }) openingsDownCanvas!: ElementRef<HTMLCanvasElement>;

  @Input() plan!: Plan;
  @Input() isModal = false;
  @Input() showEloPlanHeader = true;

  private profileService = inject(ProfileService);
  private appService = inject(AppService);
  private plansElosService = inject(PlansElosService);

  themeChart: Chart | null = null;
  openingChart: Chart | null = null;

  profile: Profile | null = null;
  totalElo = 1500;
  themesLabels: string[] = [];
  themesElos: number[] = [];
  openingsLabels: string[] = [];
  openingsElos: number[] = [];

  segment: 'themesUp' | 'themesDown' | 'themesItems' | 'openingsUp' | 'openingsDown' | 'openingsItems' = 'themesUp';
  isLoading = true;

  /** Opciones de las gráficas con los colores del tema activo (los fijos se perdían en los temas claros). */
  options = this.buildOptions();

  private buildOptions() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: 8 },
      plugins: {
        legend: {
          display: false,
        }
      },
      scales: {
        r: {
          angleLines: {
            color: themeColor('--cc-elo', 0.6, 'rgba(232, 168, 87, 0.6)'),
          },
          grid: {
            color: themeColor('--color-base-content', 0.12, 'rgba(255, 255, 255, 0.12)'),
          },
          pointLabels: {
            color: themeColor('--color-base-content', 0.8, '#d1d5db'),
            font: { size: 12 },
          },
          ticks: {
            color: themeColor('--color-base-content', 0.7, '#9ca3af'),
            backdropColor: 'transparent',
            callback: function (value: any) {
              return value.toString();
            }
          }
        }
      }
    };
  }

  constructor() {
    Chart.register(...registerables);
  }

  ngOnInit() {
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.getElos();
    }, 1000);
  }

  async getElos() {
    this.profileService.subscribeToProfile().subscribe(profile => {
      this.profile = profile;
    });

    let elos: { [key: string]: number };
    let openings: { [key: string]: number };

    if (this.plan.planType === 'custom' && this.plan.uidCustomPlan) {
      const planElos: PlanElos = await this.plansElosService.getOnePlanElo(this.plan.uidCustomPlan);
      elos = planElos.themes || {};
      openings = planElos.openings || {};
      this.totalElo = planElos.total || 1500;
    } else {
      elos = this.profileService.getElosThemesByPlanType(this.plan.planType);

      console.log('elos ', JSON.stringify(elos), 'planType ', this.plan.planType);
      this.totalElo = this.profileService.getEloTotalByPlanType(this.plan.planType);
      openings = this.profileService.getElosOpeningsByPlanType(this.plan.planType);
    }

    // ordenar elos de mayor a menor
    const elosShort = Object.entries(elos).sort((a, b) => b[1] - a[1]);
    const openingsShort = Object.entries(openings).sort((a, b) => b[1] - a[1]);

    // Limpiar arrays
    this.themesLabels = [];
    this.themesElos = [];
    this.openingsLabels = [];
    this.openingsElos = [];

    elosShort.forEach(([key, value]) => {
      this.themesLabels.push(this.appService.getNameThemePuzzleByValue(key) || key);
      this.themesElos.push(value);
    });

    openingsShort.forEach(([key, value]) => {
      this.openingsLabels.push(this.appService.getNameOpeningByValue(key) || key);
      this.openingsElos.push(value);
    });

    // Construir todos los gráficos después de un pequeño delay para asegurar que los canvas estén renderizados
    setTimeout(() => {
      this.options = this.buildOptions();
      this.buildThemesUpChart();
      this.buildThemesDownChart();
      this.buildOpeningsUpChart();
      this.buildOpeningsDownChart();
      this.isLoading = false;
    }, 100);
  }

  buildThemesUpChart() {
    if (!this.themesUpCanvas?.nativeElement) {
      return;
    }

    this.themeChart = new Chart(this.themesUpCanvas.nativeElement, {
      type: 'radar',
      data: {
        labels: this.themesLabels.slice(0, 7),
        datasets: [
          {
            label: 'ELO',
            data: this.themesElos.slice(0, 7),
            backgroundColor: themeColor('--color-success', 0.2, 'rgba(47, 223, 117, 0.2)'),
            borderColor: themeColor('--color-success', 0.7, 'rgba(41, 196, 103, 0.7)'),
            borderWidth: 1,
          }
        ]
      },
      options: this.options
    });
  }

  buildThemesDownChart() {
    if (!this.themesDownCanvas?.nativeElement) {
      return;
    }

    this.themeChart = new Chart(this.themesDownCanvas.nativeElement, {
      type: 'radar',
      data: {
        labels: this.themesLabels.slice(-7),
        datasets: [
          {
            label: 'ELO',
            data: this.themesElos.slice(-7),
            backgroundColor: themeColor('--color-error', 0.2, 'rgba(255, 73, 97, 0.2)'),
            borderColor: themeColor('--color-error', 0.7, 'rgba(224, 64, 85, 0.7)'),
            borderWidth: 1,
          }
        ]
      },
      options: this.options
    });
  }

  buildOpeningsUpChart() {
    if (!this.openingsUpCanvas?.nativeElement) {
      return;
    }

    this.openingChart = new Chart(this.openingsUpCanvas.nativeElement, {
      type: 'radar',
      data: {
        labels: this.openingsLabels.slice(0, 7),
        datasets: [
          {
            label: 'ELO',
            data: this.openingsElos.slice(0, 7),
            backgroundColor: themeColor('--color-success', 0.2, 'rgba(47, 223, 117, 0.2)'),
            borderColor: themeColor('--color-success', 0.7, 'rgba(41, 196, 103, 0.7)'),
            borderWidth: 1,
          }
        ]
      },
      options: this.options
    });
  }

  buildOpeningsDownChart() {
    if (!this.openingsDownCanvas?.nativeElement) {
      return;
    }

    this.openingChart = new Chart(this.openingsDownCanvas.nativeElement, {
      type: 'radar',
      data: {
        labels: this.openingsLabels.slice(-7),
        datasets: [
          {
            label: 'ELO',
            data: this.openingsElos.slice(-7),
            backgroundColor: themeColor('--color-error', 0.2, 'rgba(255, 73, 97, 0.2)'),
            borderColor: themeColor('--color-error', 0.7, 'rgba(224, 64, 85, 0.7)'),
            borderWidth: 1,
          }
        ]
      },
      options: this.options
    });
  }

  /** La pestaña «Temas» está activa (con cualquiera de sus tres vistas). */
  get isThemes(): boolean {
    return this.segment.startsWith('themes');
  }

  setSegment(segment: typeof this.segment) {
    this.segment = segment;
  }
}

