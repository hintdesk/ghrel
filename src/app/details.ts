import { DecimalPipe, NgOptimizedImage } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, catchError, switchMap } from 'rxjs';
import { ZardCardImports } from '@/shared/components/card/card.imports';
import { ZardChartImports } from '@/shared/components/chart/chart.imports';
import type { ZardChartConfig, ZardChartSeries } from '@/shared/components/chart/chart.types';
import { GithubService, Release } from './github.service';

@Component({
  selector: 'app-details',
  imports: [DecimalPipe, NgOptimizedImage, RouterLink, ZardCardImports, ZardChartImports],
  templateUrl: './details.html',
})
export class Details {
  private readonly github = inject(GithubService);
  private readonly route = inject(ActivatedRoute);

  protected readonly owner = signal('');
  protected readonly repo = signal('');
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly stars = signal<number | null>(null);
  protected readonly starsError = signal('');
  protected readonly releases = signal<Release[]>([]);
  protected readonly rows = computed(() => this.releases().map(release => ({
    ...release,
    total: release.assets.reduce((sum, asset) => sum + asset.download_count, 0),
  })));
  protected readonly chartData = computed(() => [...this.rows()].reverse().map(release => ({
    release: release.tag_name,
    downloads: release.total,
  })));
  protected readonly totalDownloads = computed(() => this.rows().reduce((sum, release) => sum + release.total, 0));
  protected readonly chartConfig: ZardChartConfig = {
    downloads: { label: 'Downloads', color: 'var(--chart-2)' },
  };
  protected readonly series: ZardChartSeries[] = [{ dataKey: 'downloads', smooth: true, showSymbol: true }];

  constructor() {
    this.route.paramMap.pipe(
      switchMap(params => {
        this.stars.set(null);
        this.starsError.set('');
        return this.github.repository(params.get('owner') ?? '', params.get('repo') ?? '').pipe(
          catchError(() => {
            this.starsError.set('Could not load stars. Please try again later.');
            return EMPTY;
          }),
        );
      }),
      takeUntilDestroyed(),
    ).subscribe(repository => this.stars.set(repository.stargazers_count));

    this.route.paramMap.pipe(
      switchMap(params => {
        const owner = params.get('owner') ?? '';
        const repo = params.get('repo') ?? '';
        this.owner.set(owner);
        this.repo.set(repo);
        this.releases.set([]);
        this.error.set('');
        this.loading.set(true);
        return this.github.releases(owner, repo).pipe(
          catchError((error: HttpErrorResponse) => {
            this.loading.set(false);
            this.error.set(error.status === 404
              ? 'Repository not found.'
              : 'Could not load releases. GitHub may be unavailable or the API rate limit reached. Please try again.');
            return EMPTY;
          }),
        );
      }),
      takeUntilDestroyed(),
    ).subscribe(releases => {
      this.releases.set(releases);
      this.loading.set(false);
    });
  }
}
