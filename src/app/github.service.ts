import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map, of, switchMap } from 'rxjs';

export interface ReleaseAsset {
  name: string;
  download_count: number;
  browser_download_url: string;
}

export interface Release {
  name: string | null;
  tag_name: string;
  html_url: string;
  assets: ReleaseAsset[];
}

export interface Repository {
  stargazers_count: number;
}

@Injectable({ providedIn: 'root' })
export class GithubService {
  private readonly http = inject(HttpClient);

  repositories(owner: string): Observable<string[]> {
    const url = `https://api.github.com/users/${encodeURIComponent(owner)}/repos`;
    const page = (number: number): Observable<string[]> =>
      this.http.get<{ name: string }[]>(`${url}?per_page=100&page=${number}`, { observe: 'response' }).pipe(
        switchMap(response => {
          if (response.body === null) throw new Error('GitHub returned an empty repository response.');
          const names = response.body.map(repo => repo.name);
          const hasNext = /(?:^|,)\s*<[^>]+>;\s*rel="next"/.test(response.headers.get('Link') ?? '');
          return hasNext ? page(number + 1).pipe(map(next => [...names, ...next])) : of(names);
        }),
      );
    return page(1);
  }

  releases(owner: string, repo: string): Observable<Release[]> {
    return this.http.get<Release[]>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases?per_page=100`,
    );
  }

  repository(owner: string, repo: string): Observable<Repository> {
    return this.http.get<Repository>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    );
  }
}
