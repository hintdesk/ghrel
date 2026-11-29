import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { provideZardCharts } from '@/shared/components/chart/chart-echarts.provider';
import { ZardChartImports } from '@/shared/components/chart/chart.imports';
import type { ZardChartConfig, ZardChartDatum, ZardChartSeries } from '@/shared/components/chart/chart.types';
import { Details } from './details';

@Component({ selector: 'z-chart', template: '<ng-content />' })
class TestChart {
  readonly zType = input('');
  readonly zConfig = input<ZardChartConfig>({});
  readonly zData = input<readonly ZardChartDatum[]>([]);
  readonly zSeries = input<readonly ZardChartSeries[]>([]);
  readonly zXAxisKey = input('');
  readonly zYAxis = input(false);
}

@Component({ selector: 'z-chart-tooltip', template: '' })
class TestChartTooltip {
  readonly zIndicator = input('');
}

describe('release details', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Details],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideZardCharts(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ owner: 'alice', repo: 'app' })) } },
      ],
    }).overrideComponent(Details, {
      remove: { imports: [ZardChartImports] },
      add: { imports: [TestChart, TestChartTooltip] },
    });
  });

  it('uses the favicon as the brand icon', () => {
    const fixture = TestBed.createComponent(Details);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.brand img')?.getAttribute('src')).toBe('favicon.svg');
  });

  it('displays each asset and the sum of its downloads', () => {
    const fixture = TestBed.createComponent(Details);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('https://api.github.com/repos/alice/app/releases?per_page=100')
      .flush([{ tag_name: 'v1.0.0', name: 'First release', html_url: 'https://github.com/alice/app/releases/tag/v1.0.0', assets: [
        { name: 'app.zip', download_count: 7, browser_download_url: 'https://github.com/app.zip' },
        { name: 'app.dmg', download_count: 3, browser_download_url: 'https://github.com/app.dmg' },
      ] }]);
    fixture.detectChanges();
    const row = fixture.nativeElement.querySelector('tbody tr') as HTMLElement;
    expect(row.textContent).toContain('First release');
    expect(row.textContent).toContain('app.zip');
    expect(row.textContent).toContain('app.dmg');
    expect(row.textContent).toContain('10');
    const chart = fixture.debugElement.query(By.directive(TestChart)).componentInstance as TestChart;
    expect(chart.zData()).toEqual([{ release: 'v1.0.0', downloads: 10 }]);
  });

  it('shows an empty state when no releases exist', () => {
    const fixture = TestBed.createComponent(Details);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('https://api.github.com/repos/alice/app/releases?per_page=100')
      .flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No releases found');
  });

  it('reports an API failure rather than an empty release list', () => {
    const fixture = TestBed.createComponent(Details);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('https://api.github.com/repos/alice/app/releases?per_page=100')
      .flush({ message: 'rate limit' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=alert]')?.textContent).toContain('rate limit');
    expect(fixture.nativeElement.textContent).not.toContain('No releases found');
  });

  it('displays the repository star count next to total downloads', () => {
    const fixture = TestBed.createComponent(Details);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('https://api.github.com/repos/alice/app/releases?per_page=100').flush([]);
    http.expectOne('https://api.github.com/repos/alice/app').flush({ stargazers_count: 1234 });
    fixture.detectChanges();
    const summaries = fixture.nativeElement.querySelector('.summary-group') as HTMLElement;
    expect(summaries.textContent).toContain('TOTAL DOWNLOADS');
    expect(summaries.textContent).toContain('STARS');
    expect(summaries.textContent).toContain('1,234');
    http.verify();
  });

  it('shows a star loading error without hiding releases', () => {
    const fixture = TestBed.createComponent(Details);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('https://api.github.com/repos/alice/app/releases?per_page=100').flush([]);
    http.expectOne('https://api.github.com/repos/alice/app')
      .flush({ message: 'rate limit' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No releases found');
    expect(fixture.nativeElement.querySelector('[role=alert]')?.textContent).toContain('Could not load stars');
    http.verify();
  });

  it('displays zero stars rather than leaving the count loading', () => {
    const fixture = TestBed.createComponent(Details);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('https://api.github.com/repos/alice/app/releases?per_page=100').flush([]);
    http.expectOne('https://api.github.com/repos/alice/app').flush({ stargazers_count: 0 });
    fixture.detectChanges();
    const summaries = fixture.nativeElement.querySelector('.summary-group') as HTMLElement;
    expect(summaries.textContent).toContain('GitHub stars');
    expect(summaries.textContent).not.toContain('Loading stars');
    expect(summaries.querySelectorAll('strong')[1].textContent).toBe('0');
    http.verify();
  });
});
