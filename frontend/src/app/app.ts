import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  OnDestroy,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatStepperModule } from '@angular/material/stepper';

import {
  AssessmentData,
  LevelTone,
  ReportTab,
  UserProfile,
} from './assessment.models';

const LOADING_STAGES = [
  'Analyzing your experience & skill profile…',
  'Evaluating AI & automation exposure…',
  'Mapping transferable strengths & skill gaps…',
  'Building your realistic 12-month roadmap…',
];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatStepperModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly platformId = inject(PLATFORM_ID);
  private loadingTimer: ReturnType<typeof setInterval> | null = null;

  readonly isLoading = signal(false);
  readonly loadingStageIndex = signal(0);
  readonly assessmentResult = signal<AssessmentData | null>(null);
  readonly submittedProfile = signal<UserProfile | null>(null);
  readonly errorMessage = signal('');
  readonly activeTab = signal<ReportTab>('all');
  readonly generatedAt = signal<string>('');

  readonly loadingStageText = computed(
    () => LOADING_STAGES[this.loadingStageIndex()] ?? LOADING_STAGES[0]
  );

  readonly reportTabs: { id: ReportTab; label: string }[] = [
    { id: 'all', label: 'Full Report' },
    { id: 'skills', label: 'Skills & Risk' },
    { id: 'paths', label: 'Career Paths' },
    { id: 'roadmap', label: '12-Month Roadmap' },
    { id: 'evidence', label: 'Methodology' },
  ];

  // Computed executive KPI metrics
  readonly skillStrengthCount = computed(
    () => this.assessmentResult()?.skillStrengths?.length ?? 0
  );

  readonly highImportanceSkillsCount = computed(() =>
    (this.assessmentResult()?.skillStrengths ?? []).filter(
      (item) => this.normalizeLevel(item.importance) === 'high'
    ).length
  );

  readonly transferableSkillCount = computed(
    () => this.assessmentResult()?.transferableSkills?.length ?? 0
  );

  readonly careerPathCount = computed(
    () => this.assessmentResult()?.futureCareerPaths?.length ?? 0
  );

  readonly skillGapCount = computed(
    () => this.assessmentResult()?.skillGaps?.length ?? 0
  );

  readonly roadmapPhaseCount = computed(
    () => this.assessmentResult()?.['12MonthRoadmap']?.length ?? 0
  );

  readonly automationStats = computed(() => {
    const items = this.assessmentResult()?.automationExposure ?? [];
    let high = 0;
    let medium = 0;
    let low = 0;

    for (const item of items) {
      const level = this.normalizeLevel(item.exposure);
      if (level === 'high') high++;
      else if (level === 'medium') medium++;
      else if (level === 'low') low++;
    }

    const total = items.length;
    const pct = (count: number) =>
      total > 0 ? Math.round((count / total) * 100) : 0;

    return {
      high,
      medium,
      low,
      total,
      highPct: pct(high),
      mediumPct: pct(medium),
      lowPct: pct(low),
    };
  });

  readonly annualLearningHours = computed(() => {
    const weekly = Number(
      this.submittedProfile()?.weeklyLearningHours ??
        this.assessmentForm.controls.goals.controls.weeklyLearningHours.value ??
        0
    );
    return Number.isFinite(weekly) && weekly > 0 ? Math.round(weekly * 52) : 0;
  });

  readonly assessmentForm = this.fb.group({
    profile: this.fb.group({
      currentRole: ['Full Stack Developer', Validators.required],
      yearsOfExperience: [11, [Validators.required, Validators.min(0)]],
      marketLocation: ['', Validators.required],
      industry: [''],
    }),
    experience: this.fb.group({
      technicalSkills: [
        'Node.js\nPHP\nHTML\nJAVASCRIPT',
        Validators.required,
      ],
      projects: [
        'Team Lead From Last 5 Years\nHandling Multiple Projects\nClient Communication',
        Validators.required,
      ],
    }),
    goals: this.fb.group({
      learningGoals: ['AI AGNETS\nCYBER SECURITY', Validators.required],
      careerGoal: ['EARN MORE', Validators.required],
      weeklyLearningHours: [10, [Validators.required, Validators.min(1)]],
    }),
  });

  ngOnDestroy(): void {
    this.stopLoadingTicker();
  }

  async submitAssessment(): Promise<void> {
    if (this.assessmentForm.invalid || this.isLoading()) {
      this.assessmentForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.loadingStageIndex.set(0);
    this.errorMessage.set('');
    this.assessmentResult.set(null);
    this.activeTab.set('all');
    this.startLoadingTicker();

    const formData = this.assessmentForm.getRawValue();
    const payload = {
      currentRole: formData.profile.currentRole,
      experience: formData.profile.yearsOfExperience,
      marketLocation: formData.profile.marketLocation,
      industry: formData.profile.industry,
      skills: formData.experience.technicalSkills,
      projects: formData.experience.projects,
      learningGoals: formData.goals.learningGoals,
      careerGoal: formData.goals.careerGoal,
      weeklyLearningHours: formData.goals.weeklyLearningHours,
    };

    try {
      const response = await fetch('http://localhost:3000/assess', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        this.errorMessage.set(
          result.message || `Request failed: ${response.status}`
        );
        return;
      }

      if (!result?.assessment) {
        this.errorMessage.set('The API returned an empty assessment.');
        return;
      }

      this.submittedProfile.set(
        result.profile ?? {
          currentRole: payload.currentRole ?? '',
          experience: payload.experience ?? 0,
          marketLocation: payload.marketLocation ?? '',
          industry: payload.industry ?? '',
          skills: this.splitLines(payload.skills),
          projects: this.splitLines(payload.projects),
          interests: this.splitLines(payload.learningGoals),
          careerGoal: payload.careerGoal ?? '',
          weeklyLearningHours: Number(payload.weeklyLearningHours ?? 0),
        }
      );

      this.assessmentResult.set(result.assessment as AssessmentData);
      this.generatedAt.set(
        new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      );

      if (isPlatformBrowser(this.platformId)) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Something went wrong.'
      );
    } finally {
      this.stopLoadingTicker();
      this.isLoading.set(false);
    }
  }

  setActiveTab(tab: ReportTab): void {
    this.activeTab.set(tab);
  }

  showSection(tab: Exclude<ReportTab, 'all'>): boolean {
    const current = this.activeTab();
    return current === 'all' || current === tab;
  }

  resetAssessment(): void {
    this.assessmentResult.set(null);
    this.errorMessage.set('');
    this.activeTab.set('all');
    if (isPlatformBrowser(this.platformId)) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  dismissError(): void {
    this.errorMessage.set('');
  }

  printReport(): void {
    if (isPlatformBrowser(this.platformId)) {
      const prevTab = this.activeTab();
      this.activeTab.set('all');
      setTimeout(() => {
        window.print();
        this.activeTab.set(prevTab);
      }, 60);
    }
  }

  normalizeLevel(value?: string): LevelTone {
    if (!value) return 'neutral';
    const text = value.toLowerCase();
    if (text.includes('high')) return 'high';
    if (text.includes('med')) return 'medium';
    if (text.includes('low')) return 'low';
    return 'neutral';
  }

  /** Strength / priority bar width (High = full, Medium = 64%, Low = 34%) */
  levelMeterPercent(value?: string): number {
    switch (this.normalizeLevel(value)) {
      case 'high':
        return 100;
      case 'medium':
        return 64;
      case 'low':
        return 34;
      default:
        return 50;
    }
  }

  padNumber(index: number): string {
    return String(index + 1).padStart(2, '0');
  }

  formatExperience(value: number | string | undefined): string {
    if (value === undefined || value === null || value === '') return '—';
    const num = Number(value);
    if (Number.isFinite(num)) {
      return `${num} ${num === 1 ? 'yr' : 'yrs'}`;
    }
    return String(value);
  }

  formatMonthlySalary(
    value: number | null | undefined,
    currencyCode?: string
  ): string {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return 'Not available';
    }

    const currency = currencyCode?.toUpperCase() ?? '';
    if (!/^[A-Z]{3}$/.test(currency)) {
      return `${value.toLocaleString()} ${currency || 'local currency'}`;
    }

    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency,
        maximumFractionDigits: 0,
      }).format(value);
    } catch (error) {
      if (error instanceof RangeError) {
        return `${currency} ${value.toLocaleString()}`;
      }
      throw error;
    }
  }

  private splitLines(value: unknown): string[] {
    if (typeof value !== 'string') return [];
    return value
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  private startLoadingTicker(): void {
    this.stopLoadingTicker();
    if (!isPlatformBrowser(this.platformId)) return;
    this.loadingTimer = setInterval(() => {
      this.loadingStageIndex.update((i) =>
        i < LOADING_STAGES.length - 1 ? i + 1 : i
      );
    }, 3200);
  }

  private stopLoadingTicker(): void {
    if (this.loadingTimer !== null) {
      clearInterval(this.loadingTimer);
      this.loadingTimer = null;
    }
  }
}
