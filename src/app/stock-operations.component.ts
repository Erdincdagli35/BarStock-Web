import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InventoryApiService, ProductDto } from './services/inventory-api.service';

interface StockRow {
  productId: number; name: string; baseUnit: 'ML' | 'G' | 'PCS';
  locationCode: 'WAREHOUSE' | 'BAR'; locationName: string; quantityBase: number;
}
interface PackagingUnit { id: number; code: string; label: string; factorToBase: number; }
interface CountItem { productId: number; name: string; expectedBase: number; countedBase: number | null; }

type OperationTab = 'transfer' | 'receipt' | 'recipe' | 'sale' | 'count';

@Component({
  selector: 'app-stock-operations',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="ops">
      <header class="ops-heading">
        <div><span class="eyebrow">BAR STOK VE SERVİS İŞLEMLERİ</span><h1>Bar operasyonları</h1>
          <p>Mal kabul, bar transferi, reçete tüketimi ve sayım akışlarını tek merkezden yönet.</p></div>
        <button class="refresh" type="button" (click)="reload()">↻ Yenile</button>
      </header>
      <nav class="tabs" aria-label="Stok operasyonları">
        <button *ngFor="let tab of tabs" type="button" [class.active]="activeTab===tab.id" (click)="selectTab(tab.id)">{{tab.label}}</button>
      </nav>
      <div class="feedback success" *ngIf="successMessage">{{successMessage}}</div>
      <div class="feedback error" *ngIf="errorMessage">{{errorMessage}}</div>

      <section class="panel" *ngIf="activeTab==='transfer'">
        <div class="panel-title"><div><h2>Depo ↔ Bar transferi</h2><p>Transfer, kaynak stoktan düşülür ve hedef lokasyona aynı miktarda eklenir.</p></div></div>
        <div class="form-grid">
          <label>Kaynak lokasyon<select [(ngModel)]="transfer.sourceLocationCode"><option value="WAREHOUSE">Depo</option><option value="BAR">Bar</option></select></label>
          <label>Hedef lokasyon<select [(ngModel)]="transfer.destinationLocationCode"><option value="BAR">Bar</option><option value="WAREHOUSE">Depo</option></select></label>
          <label>Envanter kalemi<select [(ngModel)]="transfer.productId"><option [ngValue]="null">Envanter kalemi seç</option><option *ngFor="let p of products" [ngValue]="p.id">{{p.name}} ({{unitLabel(p.baseUnit)}})</option></select></label>
          <label>Miktar ({{selectedProductUnit(transfer.productId)}})<input type="number" min="0.001" step="0.001" [(ngModel)]="transfer.quantityBase"></label>
        </div>
        <p class="hint" *ngIf="transfer.sourceLocationCode===transfer.destinationLocationCode">Kaynak ve hedef lokasyon farklı olmalıdır.</p>
        <button class="primary" [disabled]="busy || !transfer.productId || transfer.quantityBase<=0 || transfer.sourceLocationCode===transfer.destinationLocationCode" (click)="submitTransfer()">Transferi tamamla</button>
        <div class="stock-preview"><h3>Mevcut lokasyon stokları</h3><div class="stock-list"><div *ngFor="let row of stockRows"><span>{{row.name}} <small>{{row.locationName}}</small></span><strong>{{row.quantityBase | number:'1.0-3'}} {{unitLabel(row.baseUnit)}}</strong></div></div></div>
      </section>

      <section class="panel" *ngIf="activeTab==='receipt'">
        <div class="panel-title"><div><h2>Fatura / mal kabul</h2><p>Yalnızca fiilen teslim alınan miktar stoğa eklenir. Eksik teslimat PARTIAL olarak kaydedilir.</p></div></div>
        <div class="form-grid">
          <label>Fatura numarası<input [(ngModel)]="receipt.invoiceNumber" placeholder="FTR-2026-001"></label>
          <label>Stok lokasyonu<select [(ngModel)]="receipt.locationCode"><option value="WAREHOUSE">Depo</option><option value="BAR">Bar</option></select></label>
          <label>Envanter kalemi<select [(ngModel)]="receipt.productId" (ngModelChange)="loadPackaging($event)"><option [ngValue]="null">Envanter kalemi seç</option><option *ngFor="let p of products" [ngValue]="p.id">{{p.name}}</option></select></label>
          <label>Paket birimi<select [(ngModel)]="receipt.packagingUnitId"><option [ngValue]="null">Temel birim ({{selectedProductUnit(receipt.productId)}})</option><option *ngFor="let u of packagingUnits" [ngValue]="u.id">{{u.label}} (×{{u.factorToBase}})</option></select></label>
          <label>Faturadaki miktar<input type="number" min="0" step="0.001" [(ngModel)]="receipt.expectedQuantity"></label>
          <label>Gerçekte gelen miktar<input type="number" min="0" step="0.001" [(ngModel)]="receipt.receivedQuantity"></label>
          <label>Birim paket alış fiyatı (€)<input type="number" min="0" step="0.01" [(ngModel)]="receipt.unitCostEur"></label>
          <label>Son kullanma tarihi<input type="date" [(ngModel)]="receipt.expiryDate"></label>
        </div>
        <p class="hint" *ngIf="receipt.receivedQuantity < receipt.expectedQuantity">Eksik teslimat: {{receipt.expectedQuantity - receipt.receivedQuantity}} birim eksik olarak kaydedilecek.</p>
        <button class="primary" [disabled]="busy || !receipt.invoiceNumber.trim() || !receipt.productId || receipt.expectedQuantity<0 || receipt.receivedQuantity<0 || receipt.receivedQuantity>receipt.expectedQuantity" (click)="submitReceipt()">Mal kabulü kaydet</button>
      </section>

      <section class="panel" *ngIf="activeTab==='recipe'">
        <div class="panel-title"><div><h2>Envanter kalemi reçetesi</h2><p>Menüden servis edilen ürün başına tüketilecek hammadde miktarlarını temel birimle tanımla.</p></div></div>
        <label class="wide-label">Menü ürünü<select [(ngModel)]="recipe.saleProductId"><option [ngValue]="null">Menü ürünü seç</option><option *ngFor="let p of products" [ngValue]="p.id">{{p.name}}</option></select></label>
        <div class="recipe-list"><div class="recipe-row" *ngFor="let line of recipe.items; let i=index">
          <label>İçerik ürünü<select [(ngModel)]="line.ingredientProductId" [name]="'ingredient'+i"><option [ngValue]="null">Bileşen seç</option><option *ngFor="let p of products" [ngValue]="p.id" [disabled]="p.id===recipe.saleProductId">{{p.name}}</option></select></label>
          <label>Miktar ({{selectedProductUnit(line.ingredientProductId)}})<input type="number" min="0.001" step="0.001" [(ngModel)]="line.quantityBase" [name]="'qty'+i"></label>
          <button class="remove" type="button" (click)="removeRecipeLine(i)" [disabled]="recipe.items.length===1">×</button>
        </div></div>
        <div class="actions"><button class="secondary" type="button" (click)="addRecipeLine()">＋ İçerik ekle</button><button class="primary" [disabled]="busy || recipeInvalid" (click)="saveRecipe()">Reçeteyi kaydet</button></div>
      </section>

      <section class="panel" *ngIf="activeTab==='sale'">
        <div class="panel-title"><div><h2>Servis kaydı</h2><p>Servis onaylandığında reçetedeki tüm hammaddeler seçilen lokasyondan FEFO sırasıyla düşülür.</p></div></div>
        <div class="form-grid">
          <label>Menüden servis edilen ürün<select [(ngModel)]="sale.saleProductId"><option [ngValue]="null">Envanter kalemi seç</option><option *ngFor="let p of products" [ngValue]="p.id">{{p.name}}</option></select></label>
          <label>Servis adedi<input type="number" min="1" step="1" [(ngModel)]="sale.quantity"></label>
          <label>Stok lokasyonu<select [(ngModel)]="sale.locationCode"><option value="BAR">Bar</option><option value="WAREHOUSE">Depo</option></select></label>
        </div>
        <div class="hint">Yetersiz stok veya tanımlanmamış reçete durumunda backend işlemi reddeder; stok hareketi kısmen uygulanmaz.</div>
        <button class="primary" [disabled]="busy || !sale.saleProductId || sale.quantity<1" (click)="recordSale()">Servisi kaydet ve reçete stoğunu düş</button>
      </section>

      <section class="panel" *ngIf="activeTab==='count'">
        <div class="panel-title"><div><h2>Stok sayımı</h2><p>Sayım başlatıldığında sistem mevcut beklenen miktarların fotoğrafını alır.</p></div></div>
        <div class="form-grid count-start">
          <label>Sayılacak lokasyon<select [(ngModel)]="countLocation"><option value="BAR">Bar</option><option value="WAREHOUSE">Depo</option></select></label>
          <button class="primary" [disabled]="busy || countId!==null" (click)="startCount()">Yeni sayım başlat</button>
        </div>
        <div *ngIf="countId!==null" class="count-editor">
          <div class="count-banner">Sayım #{{countId}} · Beklenen ve fiili miktarları karşılaştır.</div>
          <div class="count-row count-head"><span>ÜRÜN</span><span>BEKLENEN</span><span>SAYILAN</span></div>
          <div class="count-row" *ngFor="let item of countItems"><strong>{{item.name}}</strong><span>{{item.expectedBase | number:'1.0-3'}}</span><input type="number" min="0" step="0.001" [(ngModel)]="item.countedBase" [name]="'count'+item.productId" placeholder="Sayım miktarı"></div>
          <button class="primary" [disabled]="busy || countInvalid" (click)="completeCount()">Sayımı onayla ve farkları düzelt</button>
        </div>
      </section>
      <div class="loading" *ngIf="busy">İşlem backend'e gönderiliyor…</div>
    </section>
  `,
  styles: [`
    :host{display:block}.ops{color:#17251f}.ops-heading{display:flex;justify-content:space-between;align-items:flex-end;margin:8px 0 26px;gap:16px}.eyebrow{font-size:10px;letter-spacing:1.5px;color:#718078;font-weight:800}.ops h1{font-size:30px;margin:8px 0 6px;letter-spacing:-.8px}.ops-heading p,.panel-title p{margin:0;color:#77847d;font-size:13px}.refresh,.secondary{border:1px solid #dce5df;background:#fff;border-radius:10px;padding:10px 15px;color:#315b47;font-weight:700;cursor:pointer}.tabs{display:flex;gap:7px;flex-wrap:wrap;border-bottom:1px solid #e4ebe6;margin-bottom:20px}.tabs button{border:0;background:transparent;padding:13px 15px;color:#748078;font-weight:700;cursor:pointer;border-bottom:2px solid transparent}.tabs button.active{color:#20734e;border-color:#27865b}.panel{background:#fff;border:1px solid #e7ede9;border-radius:16px;padding:24px;box-shadow:0 5px 20px #233d2c08}.panel-title{margin-bottom:22px}.panel-title h2{margin:0 0 7px;font-size:19px}.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:17px;margin-bottom:20px}.ops label{display:flex;flex-direction:column;gap:7px;font-size:12px;font-weight:700;color:#536158}.ops input,.ops select{width:100%;box-sizing:border-box;border:1px solid #dce5df;border-radius:9px;padding:11px 12px;background:#fff;color:#26382e;font:inherit;font-weight:500;min-height:42px}.primary{background:#247b53;color:white;border:0;border-radius:10px;padding:12px 18px;font-weight:750;cursor:pointer}.primary:disabled{opacity:.45;cursor:not-allowed}.hint{background:#f5f8f5;color:#65746a;padding:12px 14px;border-radius:9px;font-size:12px;margin:12px 0 18px}.stock-preview{border-top:1px solid #edf1ee;margin-top:25px;padding-top:20px}.stock-preview h3{font-size:14px}.stock-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 18px}.stock-list>div{display:flex;justify-content:space-between;gap:10px;padding:10px;background:#f8faf8;border-radius:8px;font-size:12px}.stock-list small{display:block;color:#849087;margin-top:3px}.wide-label{max-width:520px}.recipe-list{margin:18px 0}.recipe-row{display:grid;grid-template-columns:1fr 1fr 38px;gap:12px;align-items:end;margin-bottom:12px}.remove{height:40px;border:1px solid #f0d8d5;background:#fff7f6;color:#b64f45;border-radius:8px;font-size:20px;cursor:pointer}.actions{display:flex;gap:10px;flex-wrap:wrap}.count-start{align-items:end;max-width:650px}.count-editor{margin-top:24px}.count-banner{background:#f1f7f2;padding:12px;border-radius:8px;margin-bottom:12px;color:#286443;font-size:13px;font-weight:700}.count-row{display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:12px;align-items:center;padding:9px;border-bottom:1px solid #edf1ee;font-size:13px}.count-row input{max-width:180px}.count-head{font-size:10px;letter-spacing:1px;color:#7b887f;font-weight:800}.count-editor>.primary{margin-top:18px}.feedback{padding:12px 15px;border-radius:9px;margin:0 0 14px;font-size:13px}.success{background:#edf8f0;color:#286443}.error{background:#fff0ee;color:#a33f35}.loading{margin-top:14px;color:#64746a;font-size:12px}@media(max-width:700px){.ops-heading{align-items:flex-start}.ops h1{font-size:24px}.form-grid,.stock-list{grid-template-columns:1fr}.panel{padding:17px}.recipe-row{grid-template-columns:1fr 1fr 32px}.count-row{grid-template-columns:1fr .7fr 1fr;gap:6px}.count-row input{min-width:0}.tabs{overflow-x:auto;flex-wrap:nowrap}.tabs button{white-space:nowrap;padding:12px 10px}}
  `]
})
export class StockOperationsComponent implements OnInit {
  private readonly api = inject(InventoryApiService);
  tabs: {id:OperationTab;label:string}[] = [
    {id:'transfer',label:'Transfer'}, {id:'receipt',label:'Mal kabul'},
    {id:'recipe',label:'Reçeteler'}, {id:'sale',label:'Servis'}, {id:'count',label:'Sayım'}
  ];
  activeTab: OperationTab = 'transfer';
  products: ProductDto[] = [];
  stockRows: StockRow[] = [];
  packagingUnits: PackagingUnit[] = [];
  busy = false;
  successMessage = '';
  errorMessage = '';
  transfer = {sourceLocationCode:'WAREHOUSE' as 'WAREHOUSE'|'BAR',destinationLocationCode:'BAR' as 'WAREHOUSE'|'BAR',productId:null as number|null,quantityBase:0};
  receipt = {invoiceNumber:'',locationCode:'WAREHOUSE' as 'WAREHOUSE'|'BAR',productId:null as number|null,packagingUnitId:null as number|null,expectedQuantity:0,receivedQuantity:0,unitCostEur:0,expiryDate:''};
  recipe = {saleProductId:null as number|null,items:[{ingredientProductId:null as number|null,quantityBase:30}]};
  sale = {saleProductId:null as number|null,quantity:1,locationCode:'BAR' as 'WAREHOUSE'|'BAR'};
  countLocation:'WAREHOUSE'|'BAR'='BAR';
  countId:number|null=null;
  countItems:CountItem[]=[];
  get recipeInvalid():boolean { return !this.recipe.saleProductId || !this.recipe.items.length || this.recipe.items.some(x=>!x.ingredientProductId || x.quantityBase<=0); }
  get countInvalid():boolean { return this.countItems.some(x=>x.countedBase===null || x.countedBase<0); }
  ngOnInit():void { this.reload(); }
  selectTab(tab:OperationTab):void { this.activeTab=tab;this.clearMessages(); }
  reload():void {
    this.api.getProducts().subscribe({next:rows=>this.products=rows,error:(e: unknown)=>this.showError(e)});
    this.api.getStock().subscribe({next:rows=>this.stockRows=rows as StockRow[],error:e=>this.showError(e)});
  }
  unitLabel(unit:string):string { return unit==='ML'?'ml':unit==='G'?'g':'adet'; }
  selectedProductUnit(id:number|null):string { return this.unitLabel(this.products.find(p=>p.id===id)?.baseUnit??'PCS'); }
  loadPackaging(id:number|null):void {
    this.packagingUnits=[];
    this.receipt.packagingUnitId=null;
    if(id) this.api.getPackagingUnits(id).subscribe({next:rows=>this.packagingUnits=rows.filter(row=>row.id!==undefined).map(row=>({ ...row, id:row.id as number })),error:e=>this.showError(e)});
  }
  submitTransfer():void {
    this.run(()=>this.api.transferStock({sourceLocationCode:this.transfer.sourceLocationCode,destinationLocationCode:this.transfer.destinationLocationCode,lines:[{productId:this.transfer.productId,quantityBase:this.transfer.quantityBase}]}),'Transfer tamamlandı.');
  }
  submitReceipt():void {
    this.run(()=>this.api.receiveInvoice({invoiceNumber:this.receipt.invoiceNumber.trim(),locationCode:this.receipt.locationCode,lines:[{productId:this.receipt.productId,packagingUnitId:this.receipt.packagingUnitId,expectedQuantity:this.receipt.expectedQuantity,receivedQuantity:this.receipt.receivedQuantity,unitCostEur:this.receipt.unitCostEur,expiryDate:this.receipt.expiryDate||null}]}),'Mal kabul kaydedildi.');
  }
  addRecipeLine():void { this.recipe.items.push({ingredientProductId:null,quantityBase:30}); }
  removeRecipeLine(index:number):void { if(this.recipe.items.length>1)this.recipe.items.splice(index,1); }
  saveRecipe():void {
    if(!this.recipe.saleProductId)return;
    this.run(()=>this.api.saveRecipe(this.recipe.saleProductId!,this.recipe.items.map(x=>({ingredientProductId:x.ingredientProductId!,quantityBase:x.quantityBase}))), 'Reçete kaydedildi.');
  }
  recordSale():void {
    if(!this.sale.saleProductId)return;
    this.run(()=>this.api.recordSale(this.sale.saleProductId!,this.sale.quantity,this.sale.locationCode),'Servis kaydedildi; reçete hammaddeleri stoktan düşüldü.');
  }
  startCount():void {
    this.clearMessages();this.busy=true;
    this.api.startCount(this.countLocation).subscribe({
      next:(result:any)=>{this.countId=result.countId;this.countItems=(result.items??[]).map((x:any)=>({productId:x.productId,name:x.name,expectedBase:Number(x.expectedBase),countedBase:null}));this.busy=false;},
      error:e=>{this.busy=false;this.showError(e);}
    });
  }
  completeCount():void {
    if(this.countId===null)return;
    this.run(()=>this.api.completeCount(this.countId!,this.countItems.map(x=>({productId:x.productId,countedBase:Number(x.countedBase)}))), 'Sayım tamamlandı; stok farkları düzeltildi.',()=>{this.countId=null;this.countItems=[];});
  }
  private run(request:()=>any,success:string,after?:()=>void):void {
    this.clearMessages();this.busy=true;
    request().subscribe({next:()=>{this.busy=false;this.successMessage=success;after?.();this.reload();},error:(e: unknown)=>{this.busy=false;this.showError(e);}});
  }
  private showError(error:any):void {
    const body=error?.error;
    this.errorMessage=body?.detail||body?.message||body?.title||error?.message||'İşlem tamamlanamadı. Backend bağlantısını kontrol et.';
  }
  private clearMessages():void {this.successMessage='';this.errorMessage='';}
}
