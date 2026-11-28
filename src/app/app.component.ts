import { Component, OnInit, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';

interface HealthResponse {
  application: string;
  backend: string;
  database: string;
  databaseName?: string;
  timestamp?: string;
  error?: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main class="page">
      <section class="panel">
        <div class="brand"><span class="brand-mark">B</span><span>BufeStock</span></div>
        <p class="eyebrow">BÜFE STOK YÖNETİMİ</p>
        <h1>BüfeStock'a hoşgeldin Erdinç 👋</h1>
        <p class="subtitle">Her şey hazır olduğunda stoklarını birlikte yönetmeye başlayacağız.</p>
        <div class="status-list">
          <div class="status-row"><div><span class="dot" [class.ok]="health?.backend === 'UP'"></span><strong>Backend API</strong></div><span class="status" [class.ok-text]="health?.backend === 'UP'">{{ health?.backend || 'Kontrol ediliyor' }}</span></div>
          <div class="status-row"><div><span class="dot" [class.ok]="health?.database === 'UP'"></span><strong>PostgreSQL</strong></div><span class="status" [class.ok-text]="health?.database === 'UP'">{{ health?.database || 'Kontrol ediliyor' }}</span></div>
        </div>
        <p class="database" *ngIf="health?.databaseName">Bağlı veritabanı: {{ health?.databaseName }}</p>
        <p class="error" *ngIf="error">{{ error }}</p>
        <button (click)="checkHealth()">Bağlantıları yeniden kontrol et</button>
        <p class="updated" *ngIf="health?.timestamp">Son kontrol: {{ health?.timestamp | date:'dd.MM.yyyy HH:mm:ss' }}</p>
      </section>
      <footer>BufeStock · İlk kurulum</footer>
    </main>`
})
export class AppComponent implements OnInit {
  private http = inject(HttpClient);
  health: HealthResponse | null = null;
  error = '';

  ngOnInit(): void { this.checkHealth(); }

  checkHealth(): void {
    this.error = '';
    this.http.get<HealthResponse>('/api/health').subscribe({
      next: (data) => { this.health = data; },
      error: () => { this.health = null; this.error = 'Backend servisine ulaşılamadı. Lütfen biraz sonra tekrar deneyin.'; }
    });
  }
}