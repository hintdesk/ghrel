import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { GithubService } from './github.service';

describe('GithubService', () => {
  let service: GithubService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(GithubService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads all repository pages', async () => {
    const result = firstValueFrom(service.repositories('alice'));
    http.expectOne('https://api.github.com/users/alice/repos?per_page=100&page=1')
      .flush([{ name: 'first' }], {
        headers: { Link: '<https://api.github.com/users/alice/repos?page=2>; rel="next"' },
      });
    http.expectOne('https://api.github.com/users/alice/repos?per_page=100&page=2')
      .flush([{ name: 'second' }]);
    expect(await result).toEqual(['first', 'second']);
  });

  it('loads the first 100 releases for the selected repository', async () => {
    const result = firstValueFrom(service.releases('alice', 'project'));
    http.expectOne('https://api.github.com/repos/alice/project/releases?per_page=100')
      .flush([{ tag_name: 'v1', name: 'First', assets: [{ name: 'app.zip', download_count: 7 }] }]);
    expect(await result).toEqual([{ tag_name: 'v1', name: 'First', assets: [{ name: 'app.zip', download_count: 7 }] }]);
  });
});
