import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { InventoryApiService, ProductDto } from './services/inventory-api.service';
import { FormsModule } from '@angular/forms';
import { StockOperationsComponent } from './stock-operations.component';

type Page = 'dashboard' | 'products' | 'stock' | 'categories' | 'reports' | 'operations';
type ProductStatus = 'Normal' | 'Kritik' | 'Tükendi';

interface Product {
  id: number;
  name: string;
  sku: string;
  category: string;
  unit: string;
  quantity: number;
  minQuantity: number;
  price: number;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, StockOperationsComponent],
  template: `
    <div class="app-shell">
      <aside class="sidebar" [class.sidebar-open]="mobileMenuOpen">
        <a class="brand" href="#" (click)="$event.preventDefault(); navigate('dashboard')">
          <img class="brand-symbol" src="barstock-mark.svg" alt="BarStock" width="40" height="40">
          <span class="brand-copy"><strong>Bar<span>Stock</span></strong><small>BAR OPERASYONLARI</small></span>
        </a>

        <div class="workspace">
          <div class="workspace-avatar">B</div>
          <div class="workspace-copy"><strong>Ana Bar</strong><small>İşletme alanı</small></div>
          <span class="workspace-chevron">⌄</span>
        </div>

        <div class="nav-label">ÇALIŞMA ALANI</div>
        <nav class="main-nav" aria-label="Ana menü">
          <button [class.active]="page === 'dashboard'" (click)="navigate('dashboard')"><span class="nav-icon">⌂</span><span>Genel Bakış</span></button>
          <button [class.active]="page === 'products'" (click)="navigate('products')"><span class="nav-icon">▦</span><span>Envanter</span><span class="nav-count">{{ products.length }}</span></button>
          <button [class.active]="page === 'stock'" (click)="navigate('stock')"><span class="nav-icon">▤</span><span>Stok & Lokasyon</span><span class="nav-dot"></span></button>
          <button [class.active]="page === 'categories'" (click)="navigate('categories')"><span class="nav-icon">◫</span><span>Kategoriler</span></button>
          <button [class.active]="page === 'reports'" (click)="navigate('reports')"><span class="nav-icon">▥</span><span>Raporlar</span></button>
          <button [class.active]="page === 'operations'" (click)="navigate('operations')"><span class="nav-icon">⇄</span><span>Operasyonlar</span></button>
        </nav>

        <div class="sidebar-bottom">
          <div class="help-card"><div class="help-icon">✳</div><strong>Her şey kontrol altında.</strong><p>Stoklarını tek yerden takip et, işini kolaylaştır.</p></div>
          <button class="profile" (click)="profileOpen = !profileOpen">
            <span class="profile-avatar">ED</span><span class="profile-copy"><strong>Erdinç Dağlı</strong><small>Yönetici</small></span><span class="profile-more">···</span>
          </button>
          <div class="profile-pop" *ngIf="profileOpen"><strong>Yönetici hesabı</strong><small>Hesap ayarları backend bağlantısıyla açılacak.</small></div>
        </div>
      </aside>

      <main class="main-area">
        <header class="topbar">
          <button class="mobile-menu" (click)="mobileMenuOpen = !mobileMenuOpen" aria-label="Menüyü aç">☰</button>
          <div class="breadcrumb"><span>Ana Bar</span><b>/</b><strong>{{ pageTitle }}</strong></div>
          <div class="topbar-right">
            <span class="demo-chip"><i></i> {{ apiConnected ? 'CANLI VERİ' : 'ÖRNEK GÖRÜNÜM' }}</span>
            <span class="topbar-divider"></span>
            <div class="date-label"><span class="date-icon">◷</span>{{ todayLabel }}</div>
            <button class="top-avatar" title="Erdinç Dağlı">ED</button>
          </div>
        </header>

        <div class="content-wrap">
          <div class="demo-notice"><span class="notice-icon">i</span><span>{{ apiConnected ? 'Backend bağlantısı etkin. Ürün ve stok bilgileri veritabanından yükleniyor.' : 'Backend bağlantısı kurulamadı; örnek veriler gösteriliyor.' }}</span><button (click)="noticeVisible = false" aria-label="Bildirimi kapat">×</button></div>

          <section *ngIf="page === 'dashboard'">
            <div class="page-heading">
              <div><div class="overline">CUMARTESİ · İŞLETME ÖZETİ</div><h1>BarStock'a hoş geldin Erdinç <span>✦</span></h1><p>İşletmenin bugünkü stok görünümü burada.</p></div>
              <button class="primary-btn" (click)="navigate('products')"><span>＋</span> Envanteri görüntüle</button>
            </div>

            <div class="stats-grid">
              <article class="stat-card"><div class="stat-top"><span>Envanter kalemi</span><span class="stat-icon green">▦</span></div><div class="stat-value">{{ products.length }} <small>ürün</small></div><div class="stat-foot"><span class="trend neutral">●</span> Kayıtlı envanter kalemi</div></article>
              <article class="stat-card"><div class="stat-top"><span>Stokta bulunan</span><span class="stat-icon blue">▤</span></div><div class="stat-value">{{ totalUnits | number:'1.0-0' }} <small>birim</small></div><div class="stat-foot">Tüm hammaddelerdeki toplam miktar</div></article>
              <article class="stat-card"><div class="stat-top"><span>Kritik stok</span><span class="stat-icon amber">!</span></div><div class="stat-value">{{ criticalCount }} <small>ürün</small></div><div class="stat-foot"><span class="trend warning">Dikkat</span> Minimum seviyenin altında</div></article>
              <article class="stat-card"><div class="stat-top"><span>Stok değeri</span><span class="stat-icon violet">€</span></div><div class="stat-value">{{ stockValue | currency:'EUR':'symbol':'1.0-0':'tr-TR' }}</div><div class="stat-foot">Mevcut miktar × birim fiyat</div></article>
            </div>

            <div class="dashboard-grid">
              <article class="surface stock-overview">
                <div class="section-head"><div><h2>Stok sağlığı</h2><p>Minimum stok seviyelerine göre genel durum</p></div><button class="text-btn" (click)="navigate('stock')">Stok detayları <span>→</span></button></div>
                <div class="health-layout">
                  <div class="donut-wrap"><div class="donut" [style.background]="stockDonut"><div><strong>{{ healthyPercent }}%</strong><small>Normal stok</small></div></div></div>
                  <div class="health-legend">
                    <div><i class="legend-dot healthy"></i><span>Normal seviyede</span><strong>{{ healthyCount }}</strong></div>
                    <div><i class="legend-dot low"></i><span>Kritik seviyede</span><strong>{{ criticalCount }}</strong></div>
                    <div><i class="legend-dot empty"></i><span>Stokta yok</span><strong>{{ emptyCount }}</strong></div>
                  </div>
                </div>
                <div class="stock-footnote"><span class="tiny-check">✓</span> Stok seviyeleri minimum miktarlarla karşılaştırılır.</div>
              </article>

              <article class="surface alerts-card">
                <div class="section-head"><div><h2>İlgilenilmesi gerekenler</h2><p>Stok takibinde öne çıkan ürünler</p></div><span class="count-pill">{{ attentionProducts.length }}</span></div>
                <div class="alert-list" *ngIf="attentionProducts.length; else noAlerts">
                  <div class="alert-row" *ngFor="let product of attentionProducts">
                    <span class="product-mini">{{ product.name.slice(0, 1) }}</span>
                    <div class="alert-info"><strong>{{ product.name }}</strong><small>{{ product.category }}</small></div>
                    <div class="alert-qty"><strong>{{ product.quantity }} {{ product.unit }}</strong><small>Min. {{ product.minQuantity }}</small></div>
                    <span class="status-badge" [class.empty-badge]="product.quantity === 0">{{ product.quantity === 0 ? 'Tükendi' : 'Kritik' }}</span>
                  </div>
                </div>
                <ng-template #noAlerts><div class="empty-state">Şu an dikkat gerektiren ürün yok.</div></ng-template>
                <button class="subtle-link" (click)="navigate('stock')">Tüm stok uyarılarını gör <span>→</span></button>
              </article>
            </div>

            <div class="lower-grid">
              <article class="surface movement-card">
                <div class="section-head"><div><h2>Son stok hareketleri</h2><p>Son kaydedilen stok hareketleri</p></div><button class="text-btn" (click)="navigate('stock')">Stok yönetimi <span>→</span></button></div>
                <div class="movement-table">
                  <div class="movement-row movement-header"><span>ÜRÜN</span><span>İŞLEM</span><span>MİKTAR</span><span>TARİH</span></div>
                  <div class="movement-row" *ngFor="let movement of movements"><span class="movement-product"><i>{{ movement.name.slice(0,1) }}</i><strong>{{ movement.name }}</strong></span><span><em [class.in]="movement.type === 'Giriş'" [class.out]="movement.type === 'Çıkış'">{{ movement.type }}</em></span><span class="movement-amount" [class.positive]="movement.type === 'Giriş'">{{ movement.type === 'Giriş' ? '+' : '−' }}{{ movement.amount }} {{ movement.unit }}</span><span class="movement-date">{{ movement.date }}</span></div>
                </div>
              </article>
              <article class="surface category-card">
                <div class="section-head"><div><h2>Kategorilere göre stok</h2><p>Ürün adedi dağılımı</p></div></div>
                <div class="category-bars"><div class="category-bar-row" *ngFor="let category of categorySummary"><div class="bar-label"><span>{{ category.name }}</span><strong>{{ category.count }}</strong></div><div class="bar-track"><span [style.width.%]="category.percent"></span></div></div></div>
                <button class="subtle-link" (click)="navigate('categories')">Kategorileri görüntüle <span>→</span></button>
              </article>
            </div>
          </section>

          <section *ngIf="page === 'products'">
            <div class="page-heading"><div><div class="overline">ENVANTER YÖNETİMİ</div><h1>Envanter</h1><p>Bar envanterindeki ürünleri, hammaddeleri ve stok seviyelerini yönet.</p></div><button class="primary-btn" (click)="openProductModal()"><span>＋</span> Yeni ürün</button></div>
            <div class="stats-strip"><div><span>Envanter kalemi</span><strong>{{ products.length }}</strong></div><div><span>Kategori</span><strong>{{ categorySummary.length }}</strong></div><div><span>Kritik ürün</span><strong class="text-amber">{{ criticalCount }}</strong></div><div><span>Toplam stok</span><strong>{{ totalUnits | number:'1.0-0' }}</strong></div></div>
            <article class="surface table-surface">
              <div class="table-toolbar"><div><h2>Ürün listesi</h2><p>{{ filteredProducts.length }} ürün listeleniyor</p></div><div class="table-actions"><div class="search-box"><span>⌕</span><input [(ngModel)]="searchTerm" placeholder="Hammadde veya kod ara..." /></div><select [(ngModel)]="productFilter"><option value="all">Tüm durumlar</option><option value="normal">Normal</option><option value="critical">Kritik</option><option value="empty">Tükendi</option></select></div></div>
              <div class="data-table-wrap"><table class="data-table"><thead><tr><th>ÜRÜN ADI</th><th>ÜRÜN KODU</th><th>KATEGORİ</th><th>STOK MİKTARI</th><th>BİRİM FİYAT</th><th>DURUM</th></tr></thead><tbody><tr *ngFor="let product of filteredProducts"><td><div class="table-product"><span>{{ product.name.slice(0,1) }}</span><strong>{{ product.name }}</strong></div></td><td class="muted-cell">{{ product.sku }}</td><td>{{ product.category }}</td><td><strong>{{ product.quantity }}</strong> <span class="muted-cell">{{ product.unit }}</span></td><td>{{ product.price | currency:'EUR':'symbol':'1.2-2':'tr-TR' }}</td><td><span class="status-badge" [class.healthy-badge]="productStatus(product) === 'Normal'" [class.empty-badge]="productStatus(product) === 'Tükendi'">{{ productStatus(product) }}</span></td></tr><tr *ngIf="filteredProducts.length === 0"><td colspan="6"><div class="empty-state">Aramana uygun ürün bulunamadı.</div></td></tr></tbody></table></div>
              <div class="table-footer"><span>Ürün ve stok bilgileri backend veritabanından yüklenir.</span><span>{{ filteredProducts.length }} kayıt</span></div>
            </article>
          </section>

          <section *ngIf="page === 'stock'">
            <div class="page-heading"><div><div class="overline">ENVANTER KONTROLÜ</div><h1>Stok durumu</h1><p>Mevcut miktarları, kritik seviyeleri ve stok ihtiyaçlarını takip et.</p></div><button class="primary-btn" (click)="stockInfoOpen = !stockInfoOpen">＋ Stok hareketi</button></div>
            <div class="inline-info" *ngIf="stockInfoOpen"><span>ⓘ</span> Stok giriş/çıkış ve parti (lot) bazlı FEFO işlemleri backend geliştirmesiyle yarın etkinleştirilecek.</div>
            <div class="stats-strip"><div><span>Toplam birim</span><strong>{{ totalUnits | number:'1.0-0' }}</strong></div><div><span>Normal stok</span><strong class="text-green">{{ healthyCount }}</strong></div><div><span>Kritik stok</span><strong class="text-amber">{{ criticalCount }}</strong></div><div><span>Stokta yok</span><strong class="text-red">{{ emptyCount }}</strong></div></div>
            <article class="surface table-surface"><div class="table-toolbar"><div><h2>Stok seviyeleri</h2><p>Seviye = mevcut stok / (minimum stok × 2), en fazla %100</p></div><div class="search-box"><span>⌕</span><input [(ngModel)]="searchTerm" placeholder="Ürün ara..." /></div></div>
              <div class="data-table-wrap"><table class="data-table"><thead><tr><th>ÜRÜN</th><th>KATEGORİ</th><th>MEVCUT STOK</th><th>MİNİMUM STOK</th><th>SEVİYE</th><th>DURUM</th></tr></thead><tbody><tr *ngFor="let product of filteredProducts"><td><div class="table-product"><span>{{ product.name.slice(0,1) }}</span><strong>{{ product.name }}</strong></div></td><td>{{ product.category }}</td><td><strong>{{ product.quantity }}</strong> {{ product.unit }}</td><td>{{ product.minQuantity }} {{ product.unit }}</td><td><div class="level-cell"><div class="level-track"><span [class.level-low]="productStatus(product) !== 'Normal'" [style.width.%]="stockLevel(product)"></span></div><small>{{ stockLevel(product) }}%</small></div></td><td><span class="status-badge" [class.healthy-badge]="productStatus(product) === 'Normal'" [class.empty-badge]="productStatus(product) === 'Tükendi'">{{ productStatus(product) }}</span></td></tr></tbody></table></div>
              <div class="table-footer"><span>Stok seviyesi, mevcut miktarın minimum stok hedefinin iki katına oranıdır; %100 ile sınırlandırılır.</span><span>{{ filteredProducts.length }} ürün</span></div>
            </article>
          </section>

          <section *ngIf="page === 'categories'">
            <div class="page-heading"><div><div class="overline">ÜRÜN GRUPLARI</div><h1>Kategoriler</h1><p>Ürünlerini düzenli gruplar altında görüntüle.</p></div><span class="soft-count">{{ categorySummary.length }} kategori</span></div>
            <div class="category-grid"><article class="surface category-tile" *ngFor="let category of categorySummary"><div class="category-tile-top"><span class="category-symbol">{{ category.icon }}</span><span class="category-count">{{ category.count }} ürün</span></div><h2>{{ category.name }}</h2><p>{{ category.description }}</p><div class="tile-progress"><span [style.width.%]="category.percent"></span></div><small>Ürün dağılımı <strong>{{ category.percent }}%</strong></small></article></div>
            <div class="inline-info"><span>ⓘ</span> Kategori oluşturma ve düzenleme işlemleri backend API hazır olduğunda bağlanacak.</div>
          </section>

          <section *ngIf="page === 'operations'"><app-stock-operations></app-stock-operations></section>

          <section *ngIf="page === 'reports'">
            <div class="page-heading"><div><div class="overline">İŞLETME ANALİZİ</div><h1>Raporlar</h1><p>Stok yapını tek ekranda değerlendir.</p></div><span class="soft-count">Örnek rapor</span></div>
            <div class="stats-grid report-stats"><article class="stat-card"><div class="stat-top"><span>Toplam stok değeri</span><span class="stat-icon violet">€</span></div><div class="stat-value">{{ stockValue | currency:'EUR':'symbol':'1.0-0':'tr-TR' }}</div><div class="stat-foot">Örnek birim fiyatlar üzerinden</div></article><article class="stat-card"><div class="stat-top"><span>Ürün çeşidi</span><span class="stat-icon green">▦</span></div><div class="stat-value">{{ products.length }}</div><div class="stat-foot">Kayıtlı örnek ürün sayısı</div></article><article class="stat-card"><div class="stat-top"><span>Stokta olmayan</span><span class="stat-icon amber">!</span></div><div class="stat-value">{{ emptyCount }}</div><div class="stat-foot">Yeniden tedarik gerektiren ürün</div></article></div>
            <div class="dashboard-grid report-grid"><article class="surface"><div class="section-head"><div><h2>Kategori bazında ürün dağılımı</h2><p>Ürün adedi karşılaştırması</p></div></div><div class="report-bars"><div *ngFor="let category of categorySummary" class="report-bar"><div><span>{{ category.name }}</span><strong>{{ category.count }}</strong></div><div class="bar-track"><span [style.width.%]="category.percent"></span></div></div></div></article><article class="surface"><div class="section-head"><div><h2>Stok değerlendirmesi</h2><p>Minimum seviyeye göre sınıflandırma</p></div></div><div class="report-summary"><div><span class="legend-dot healthy"></span><span>Normal stok</span><strong>{{ healthyCount }}</strong></div><div><span class="legend-dot low"></span><span>Kritik stok</span><strong>{{ criticalCount }}</strong></div><div><span class="legend-dot empty"></span><span>Stokta yok</span><strong>{{ emptyCount }}</strong></div></div></article></div>
            <div class="inline-info"><span>ⓘ</span> Zaman aralığına göre stok hareketi ve tüketim raporları, gerçek hareket kayıtları oluştuğunda eklenecek.</div>
          </section>
        </div>
        <footer class="app-footer"><span>© 2026 BarStock</span><span>Bar envanteri ve operasyon yönetimi.</span><span class="build-version" title="Çalışan sürümün Git commit kimliği"><small>BUILD</small><strong>{{ buildVersion }}</strong></span><span class="system-ready"><i></i> Sistem arayüzü hazır</span></footer>
      </main>
    </div>

    <div class="modal-backdrop" *ngIf="productModalOpen" (click)="closeProductModal()">
      <section class="modal-card" (click)="$event.stopPropagation()">
        <div class="modal-head"><div><span class="overline">ENVANTERE EKLE</span><h2>Yeni ürün</h2><p>Ürün kartı için temel bilgileri gir.</p></div><button class="modal-close" (click)="closeProductModal()">×</button></div>
        <div class="modal-form"><label>Ürün adı<input [(ngModel)]="draft.name" placeholder="Örn. London Dry Gin" /></label><div class="form-row"><label>Ürün kodu<input [(ngModel)]="draft.sku" placeholder="UR-010" /></label><label>Kategori<select [(ngModel)]="draft.category"><option *ngFor="let category of categorySummary" [value]="category.name">{{ category.name }}</option></select></label></div><div class="form-row"><label>Stok miktarı<input type="number" min="0" [(ngModel)]="draft.quantity" /></label><label>Minimum stok<input type="number" min="0" [(ngModel)]="draft.minQuantity" /></label></div><div class="form-row"><label>Birim<select [(ngModel)]="draft.unit"><option>adet</option><option>ml</option><option>g</option><option>kg</option></select></label><label>Birim maliyet (€ / seçili birim)<input type="number" min="0" step="0.01" [(ngModel)]="draft.price" /></label></div><div class="form-row" *ngIf="draft.unit === 'ml'"><label>Bir şişe (ml)<input type="number" min="1" [(ngModel)]="draft.bottleMl" /></label><label>Bir kolideki şişe sayısı<input type="number" min="1" [(ngModel)]="draft.bottlesPerCase" /></label></div></div>
        <div class="modal-note">Envanter kaydı backend'e gönderilir. Miktar seçilen temel birimde tutulur.</div>
        <div class="modal-actions"><button class="cancel-btn" (click)="closeProductModal()">Vazgeç</button><button class="primary-btn" [disabled]="!draft.name.trim()" (click)="saveDraft()">Ürünü kaydet</button></div>
      </section>
    </div>
  `
})
export class AppComponent {
  constructor(private readonly inventoryApi: InventoryApiService) {
    void this.loadBuildVersion();
    this.loadFromApi();
  }

  apiConnected = false;
  buildVersion = 'v1.0.0+local';

  private async loadBuildVersion(): Promise<void> {
    try {
      const response = await fetch('/version.json', { cache: 'no-store' });
      if (!response.ok) return;
      const metadata = await response.json() as { commit?: string };
      if (metadata.commit) this.buildVersion = `v1.0.0+${metadata.commit.slice(0, 7)}`;
    } catch {
      // Keep the local fallback when build metadata is unavailable.
    }
  }

  private loadFromApi(): void {
    this.inventoryApi.getCategories().subscribe({
      next: rows => {
        const icons = ['◉', '⌁', '✳', '▧'];
        this.categoryMeta = rows.map((category, index) => ({
          id: category.id,
          name: category.name,
          icon: icons[index % icons.length],
          description: 'Ürün kategorisi'
        }));
      }
    });
    this.refreshProducts();
  }

  private refreshProducts(): void {
    this.inventoryApi.getProducts().subscribe({
      next: rows => {
        this.products = rows.map(row => this.toProduct(row));
        this.apiConnected = true;
      },
      error: () => { this.apiConnected = false; }
    });
  }

  private toProduct(row: ProductDto): Product {
    return {
      id: row.id,
      name: row.name,
      sku: row.sku,
      category: row.category ?? 'Diğer',
      unit: row.baseUnit === 'ML' ? 'ml' : row.baseUnit === 'G' ? 'g' : 'adet',
      quantity: row.totalStockBase,
      minQuantity: row.minStockBase,
      price: row.costPerBaseUnitEur
    };
  }
  page: Page = 'dashboard';
  mobileMenuOpen = false;
  profileOpen = false;
  noticeVisible = true;
  productModalOpen = false;
  stockInfoOpen = false;
  searchTerm = '';
  productFilter = 'all';
  todayLabel = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date());

  products: Product[] = [
    { id: 1, name: 'London Dry Gin 700 ml', sku: 'ICE-001', category: 'Distile İçecekler', unit: 'ml', quantity: 4200, minQuantity: 24, price: 7.5 },
    { id: 2, name: 'Tonic Water 200 ml', sku: 'ICE-002', category: 'Miks & Şuruplar', unit: 'ml', quantity: 1800, minQuantity: 24, price: 35 },
    { id: 3, name: 'Lime Juice 1 L', sku: 'ICE-003', category: 'Miks & Şuruplar', unit: 'ml', quantity: 1200, minQuantity: 12, price: 12 },
    { id: 4, name: 'Elderflower Şurubu', sku: 'ICE-004', category: 'Miks & Şuruplar', unit: 'ml', quantity: 0, minQuantity: 12, price: 30 },
    { id: 5, name: 'Limon', sku: 'GID-001', category: 'Miks & Şuruplar', unit: 'paket', quantity: 14, minQuantity: 8, price: 42 },
    { id: 6, name: 'Taze Nane', sku: 'GID-002', category: 'Garnitür & Taze Ürün', unit: 'g', quantity: 800, minQuantity: 2, price: 310 },
    { id: 7, name: 'Lager Bira 500 ml', sku: 'ATI-001', category: 'Garnitür & Taze Ürün', unit: 'adet', quantity: 26, minQuantity: 10, price: 32 },
    { id: 8, name: 'Kuru Portakal', sku: 'ATI-002', category: 'Garnitür & Taze Ürün', unit: 'g', quantity: 250, minQuantity: 12, price: 25 },
    { id: 9, name: 'Kokteyl Peçetesi', sku: 'SAR-001', category: 'Sarf & Sunum', unit: 'adet', quantity: 16, minQuantity: 5, price: 18 },
    { id: 10, name: 'Pipet', sku: 'SAR-002', category: 'Sarf & Sunum', unit: 'paket', quantity: 0, minQuantity: 4, price: 24 }
  ];

  movements = [
    { name: 'Su 0.5 L', type: 'Giriş', amount: 48, unit: 'adet', date: '28 Kas 2026' },
    { name: 'Kola 330 ml', type: 'Çıkış', amount: 6, unit: 'adet', date: '28 Kas 2026' },
    { name: 'Tost Ekmeği', type: 'Giriş', amount: 10, unit: 'paket', date: '27 Kas 2026' },
    { name: 'Çikolata', type: 'Çıkış', amount: 4, unit: 'adet', date: '27 Kas 2026' }
  ];

  categoryMeta = [
    { name: 'Distile İçecekler', icon: '◉', description: 'Cin, votka, rom, tekila ve viski' },
    { name: 'Şarap & Köpüklü', icon: '⌁', description: 'Şarap, prosecco ve köpüklü çeşitler' },
    { name: 'Bira', icon: '✳', description: 'Şişe, kutu ve fıçı bira' },
    { name: 'Miks & Şuruplar', icon: '▧', description: 'Mikserler, püreler ve şuruplar' },
    { name: 'Garnitür & Taze Ürün', icon: '✦', description: 'Meyve, ot ve kokteyl garnitürleri' },
    { name: 'Kahve & Çay', icon: '◌', description: 'Kahve, çay ve sıcak içecek girdileri' },
    { name: 'Sarf & Sunum', icon: '◇', description: 'Peçete, pipet, bardak ve sarf malzemeleri' }
  ];

  draft = { name: '', sku: '', category: 'Miks & Şuruplar', unit: 'ml', quantity: 0, minQuantity: 0, price: 0, bottleMl: 700, bottlesPerCase: 6 };

  get pageTitle(): string {
    return ({ dashboard: 'Genel Bakış', products: 'Envanter', stock: 'Stok Durumu', categories: 'Kategoriler', reports: 'Raporlar', operations: 'Operasyonlar' } as Record<Page, string>)[this.page];
  }
  get totalUnits(): number { return this.products.reduce((sum, product) => sum + product.quantity, 0); }
  get stockValue(): number { return this.products.reduce((sum, product) => sum + product.quantity * product.price, 0); }
  productStatus(product: Product): ProductStatus {
    if (product.quantity <= 0) return 'Tükendi';
    if (product.quantity <= product.minQuantity) return 'Kritik';
    return 'Normal';
  }
  get criticalCount(): number { return this.products.filter(p => this.productStatus(p) === 'Kritik').length; }
  get emptyCount(): number { return this.products.filter(p => this.productStatus(p) === 'Tükendi').length; }
  get healthyCount(): number { return this.products.filter(p => this.productStatus(p) === 'Normal').length; }
  get healthyPercent(): number { return this.products.length ? Math.round(this.healthyCount / this.products.length * 100) : 0; }
  get stockDonut(): string {
    const healthy = this.healthyCount / Math.max(this.products.length, 1) * 100;
    const critical = this.criticalCount / Math.max(this.products.length, 1) * 100;
    return 'conic-gradient(#26845c 0 ' + healthy + '%, #e8ad48 ' + healthy + '% ' + (healthy + critical) + '%, #e36e66 ' + (healthy + critical) + '% 100%)';
  }
  get attentionProducts(): Product[] { return this.products.filter(p => this.productStatus(p) !== 'Normal').slice(0, 4); }
  get categorySummary() {
    const total = Math.max(this.products.length, 1);
    return this.categoryMeta.map(category => {
      const count = this.products.filter(p => p.category === category.name).length;
      return { ...category, count, percent: Math.round(count / total * 100) };
    });
  }
  get filteredProducts(): Product[] {
    const term = this.searchTerm.toLocaleLowerCase('tr-TR').trim();
    return this.products.filter(product => {
      const matchesTerm = !term || product.name.toLocaleLowerCase('tr-TR').includes(term) || product.sku.toLocaleLowerCase('tr-TR').includes(term);
      const status = this.productStatus(product);
      const matchesFilter = this.productFilter === 'all' || (this.productFilter === 'normal' && status === 'Normal') || (this.productFilter === 'critical' && status === 'Kritik') || (this.productFilter === 'empty' && status === 'Tükendi');
      return matchesTerm && matchesFilter;
    });
  }
  stockLevel(product: Product): number {
    return Math.min(100, Math.round(product.quantity / Math.max(product.minQuantity * 2, 1) * 100));
  }
  navigate(page: Page): void {
    this.page = page;
    this.mobileMenuOpen = false;
    this.searchTerm = '';
    this.productFilter = 'all';
  }
  openProductModal(): void {
    this.draft = { name: '', sku: 'UR-' + String(this.products.length + 1).padStart(3, '0'), category: 'Distile İçecekler', unit: 'adet', quantity: 0, minQuantity: 0, price: 0, bottleMl: 700, bottlesPerCase: 6 };
    this.productModalOpen = true;
  }
  closeProductModal(): void { this.productModalOpen = false; }
  saveDraft(): void {
    if (!this.draft.name.trim()) return;
    const category = this.categoryMeta.find(item => item.name === this.draft.category) as (typeof this.categoryMeta[number] & { id?: number }) | undefined;
    const baseUnit = this.draft.unit === 'ml' ? 'ML' : (this.draft.unit === 'g' || this.draft.unit === 'kg') ? 'G' : 'PCS';
    const unitFactor = this.draft.unit === 'kg' ? 1000 : 1;
    this.inventoryApi.createProduct({
      sku: this.draft.sku,
      name: this.draft.name.trim(),
      categoryId: category?.id ?? null,
      baseUnit,
      minStockBase: this.draft.minQuantity * unitFactor,
      costPerBaseUnitEur: this.draft.price / unitFactor,
      initialStockBase: this.draft.quantity * unitFactor,
      initialLocationCode: 'WAREHOUSE',
      packagingUnits: baseUnit === 'ML' ? [
        { code: 'BOTTLE', label: `Şişe (${this.draft.bottleMl} ml)`, factorToBase: this.draft.bottleMl },
        { code: 'CASE', label: `Koli (${this.draft.bottlesPerCase} × ${this.draft.bottleMl} ml)`, factorToBase: this.draft.bottleMl * this.draft.bottlesPerCase }
      ] : baseUnit === 'G' && this.draft.unit === 'kg' ? [
        { code: 'KG', label: 'Kilogram (1 kg)', factorToBase: 1000 }
      ] : []
    }).subscribe({
      next: () => {
        this.productModalOpen = false;
        this.refreshProducts();
      }
    });
  }
}
