import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Home } from './home';
import { vi } from 'vitest';

describe('repository selection', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('uses the favicon as the brand icon', () => {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.brand img')?.getAttribute('src')).toBe('favicon.svg');
  });

  it('filters suggestions and opens a matching repository', async () => {
    const fixture = TestBed.createComponent(Home);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
    const owner = fixture.nativeElement.querySelector('#owner') as HTMLInputElement;
    const repo = fixture.nativeElement.querySelector('#repo') as HTMLInputElement;
    owner.value = 'alice';
    owner.dispatchEvent(new Event('input'));
    owner.dispatchEvent(new Event('blur'));
    http.expectOne('https://api.github.com/users/alice/repos?per_page=100&page=1')
      .flush([{ name: 'alpha' }, { name: 'beta' }]);
    repo.value = 'alp';
    repo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(Array.from(fixture.nativeElement.querySelectorAll('option'), (element: Element) => element.getAttribute('value'))).toEqual(['alpha']);
    repo.value = 'ALPHA';
    repo.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    expect(navigate).toHaveBeenCalledWith(['/', 'alice', 'alpha']);
    http.verify();
  });

  it('shows an error instead of navigating for a missing repository', () => {
    const fixture = TestBed.createComponent(Home);
    const http = TestBed.inject(HttpTestingController);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    fixture.detectChanges();
    const owner = fixture.nativeElement.querySelector('#owner') as HTMLInputElement;
    const repo = fixture.nativeElement.querySelector('#repo') as HTMLInputElement;
    owner.value = 'alice';
    owner.dispatchEvent(new Event('input'));
    owner.dispatchEvent(new Event('blur'));
    http.expectOne('https://api.github.com/users/alice/repos?per_page=100&page=1').flush([{ name: 'alpha' }]);
    repo.value = 'missing';
    repo.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=alert]')?.textContent).toContain('not found');
    expect(navigate).not.toHaveBeenCalled();
    http.verify();
  });

  it('waits for the repository list when submitted while loading', () => {
    const fixture = TestBed.createComponent(Home);
    const http = TestBed.inject(HttpTestingController);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
    const owner = fixture.nativeElement.querySelector('#owner') as HTMLInputElement;
    const repo = fixture.nativeElement.querySelector('#repo') as HTMLInputElement;
    owner.value = 'alice';
    owner.dispatchEvent(new Event('input'));
    owner.dispatchEvent(new Event('blur'));
    const request = http.expectOne('https://api.github.com/users/alice/repos?per_page=100&page=1');
    repo.value = 'alpha';
    repo.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    expect(navigate).not.toHaveBeenCalled();
    request.flush([{ name: 'alpha' }]);
    expect(navigate).toHaveBeenCalledWith(['/', 'alice', 'alpha']);
    http.verify();
  });

  it('does not use repositories from a previously entered username', () => {
    const fixture = TestBed.createComponent(Home);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    const owner = fixture.nativeElement.querySelector('#owner') as HTMLInputElement;
    owner.value = 'alice';
    owner.dispatchEvent(new Event('input'));
    owner.dispatchEvent(new Event('blur'));
    const oldRequest = http.expectOne('https://api.github.com/users/alice/repos?per_page=100&page=1');
    owner.value = 'bob';
    owner.dispatchEvent(new Event('input'));
    expect(oldRequest.cancelled).toBe(true);
    owner.dispatchEvent(new Event('blur'));
    http.expectOne('https://api.github.com/users/bob/repos?per_page=100&page=1').flush([{ name: 'new-repo' }]);
    fixture.detectChanges();
    expect(Array.from(fixture.nativeElement.querySelectorAll('option'), (element: Element) => element.getAttribute('value'))).toEqual(['new-repo']);
    http.verify();
  });

  it('reports API errors instead of claiming the repository does not exist', () => {
    const fixture = TestBed.createComponent(Home);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    const owner = fixture.nativeElement.querySelector('#owner') as HTMLInputElement;
    owner.value = 'alice';
    owner.dispatchEvent(new Event('input'));
    owner.dispatchEvent(new Event('blur'));
    http.expectOne('https://api.github.com/users/alice/repos?per_page=100&page=1')
      .flush({ message: 'rate limit' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=alert]')?.textContent).toContain('rate limit');
    http.verify();
  });
});
