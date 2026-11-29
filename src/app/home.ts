import { NgOptimizedImage } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardImports } from '@/shared/components/card/card.imports';
import { ZardInputComponent } from '@/shared/components/input/input.component';
import { GithubService } from './github.service';

@Component({
  selector: 'app-home',
  imports: [NgOptimizedImage, ZardButtonComponent, ZardCardImports, ZardInputComponent],
  templateUrl: './home.html',
})
export class Home {
  private readonly github = inject(GithubService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  private loadedOwner = '';
  private requestedOwner = '';
  private submitWhenLoaded = false;

  protected readonly owner = signal('');
  protected readonly repo = signal('');
  protected readonly repos = signal<string[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly suggestions = computed(() => {
    const query = this.repo().trim().toLowerCase();
    return this.repos().filter(name => name.toLowerCase().includes(query));
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.request?.unsubscribe());
  }

  protected ownerInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.setOwner(event.target.value);
  }

  protected repoInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.setRepo(event.target.value);
  }

  protected setOwner(value: string): void {
    if (value !== this.owner()) {
      this.request?.unsubscribe();
      this.owner.set(value);
      this.repos.set([]);
      this.loadedOwner = '';
      this.requestedOwner = '';
      this.submitWhenLoaded = false;
      this.loading.set(false);
      this.error.set('');
    }
  }

  protected setRepo(value: string): void {
    this.repo.set(value);
    this.error.set('');
  }

  protected loadRepositories(): void {
    const owner = this.owner().trim();
    if (!owner || this.loadedOwner.toLowerCase() === owner.toLowerCase() || this.requestedOwner === owner) return;
    this.request?.unsubscribe();
    this.requestedOwner = owner;
    this.loading.set(true);
    this.error.set('');
    this.request = this.github.repositories(owner).subscribe({
      next: repos => {
        this.repos.set(repos);
        this.loadedOwner = owner;
        this.requestedOwner = '';
        this.loading.set(false);
        if (this.submitWhenLoaded) {
          this.submitWhenLoaded = false;
          this.show();
        }
      },
      error: (error: HttpErrorResponse) => {
        this.requestedOwner = '';
        this.submitWhenLoaded = false;
        this.loading.set(false);
        this.error.set(error.status === 404
          ? 'GitHub user not found.'
          : 'Could not load repositories. GitHub may be unavailable or the API rate limit reached. Please try again.');
      },
    });
  }

  protected show(): void {
    const owner = this.owner().trim();
    const repo = this.repo().trim();
    if (!owner || !repo) {
      this.error.set('Enter a GitHub username and repository name.');
      return;
    }
    if (this.loadedOwner.toLowerCase() !== owner.toLowerCase()) {
      this.submitWhenLoaded = true;
      this.loadRepositories();
      return;
    }
    const match = this.repos().find(name => name.toLowerCase() === repo.toLowerCase());
    if (!match) {
      this.error.set('Repository not found for this GitHub user.');
      return;
    }
    void this.router.navigate(['/', owner, match]);
  }
}
