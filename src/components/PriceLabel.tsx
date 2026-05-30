'use client';

import { useEffect, useRef, useState } from 'react';
import { Product } from '@/lib/types';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';

interface PriceLabelProps {
  product: Product | null;
}

const CATEGORY_CONFIG: Record<string, { emoji: string; bg: string; color: string }> = {
  indoor:           { emoji: '🏠', bg: '#dcfce7', color: '#166534' },
  outdoor:          { emoji: '☀️', bg: '#fef9c3', color: '#854d0e' },
  pots:             { emoji: '🪴', bg: '#ede9fe', color: '#5b21b6' },
  spray:            { emoji: '💧', bg: '#dbeafe', color: '#1e40af' },
  'watering can':   { emoji: '🚿', bg: '#cffafe', color: '#155e75' },
  manure:           { emoji: '🌱', bg: '#fef3c7', color: '#92400e' },
};

const getCategoryCfg = (cat: string) =>
  CATEGORY_CONFIG[cat?.toLowerCase()] || { emoji: '🌿', bg: '#f0fdf4', color: '#166534' };

const getCareInfo = (cat: string) => {
  const k = cat?.toLowerCase() || '';
  if (k === 'indoor')       return { water: '💧 Low',    sun: '🌤 Indirect' };
  if (k === 'outdoor')      return { water: '💧💧 High', sun: '☀️ Full Sun'  };
  return null; // no care icons for non-plant items
};

export default function PriceLabel({ product }: PriceLabelProps) {
  const barcodeRef = useRef<HTMLCanvasElement>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (barcodeRef.current && product?.sku) {
      try {
        JsBarcode(barcodeRef.current, product.sku, {
          format: 'CODE128', lineColor: '#000',
          width: 1, height: 20, displayValue: false, margin: 0,
        });
      } catch {}
    }
  }, [product]);

  useEffect(() => {
    if (!product?.sku) return;
    // QR redirects to the store website
    const siteUrl = 'https://www.vrindavangardens.in/';
    QRCode.toDataURL(siteUrl, { width: 80, margin: 0, color: { dark: '#000', light: '#fff' } })
      .then(setQrDataUrl).catch(() => {});
  }, [product]);

  const handlePrint = async () => {
    if (!product) return;

    const isPlant = ['indoor', 'outdoor'].includes(product.category?.toLowerCase() || '');

    let barcodeImgSrc = '';
    if (product.sku) {
      const tmp = document.createElement('canvas');
      try {
        JsBarcode(tmp, product.sku, {
          format: 'CODE128', lineColor: '#000', width: 1, height: isPlant ? 12 : 25,
          displayValue: false, margin: 0,
        });
        barcodeImgSrc = tmp.toDataURL('image/png');
      } catch {}
    }

    const siteUrl = 'https://www.vrindavangardens.in/';
    const catCfg = getCategoryCfg(product.category || '');
    
    // Pure black SVG helper functions for high-contrast thermal printing
    const getCategorySvgPrint = (cat: string) => {
      const k = cat?.toLowerCase() || '';
      const stroke = `stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"`;
      const style = `style="display:inline-block; vertical-align:middle; margin-right:0.6mm; width:7pt; height:7pt;"`;
      
      if (k === 'indoor') {
        return `<svg viewBox="0 0 24 24" fill="none" ${stroke} ${style}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`;
      }
      if (k === 'outdoor') {
        return `<svg viewBox="0 0 24 24" fill="none" ${stroke} ${style}><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>`;
      }
      if (k === 'pots') {
        return `<svg viewBox="0 0 24 24" fill="none" ${stroke} ${style}><path d="M5 3h14l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 3z"/><path d="M3 3h18"/></svg>`;
      }
      if (k === 'spray' || k === 'watering can') {
        return `<svg viewBox="0 0 24 24" fill="none" ${stroke} ${style}><path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-11-7-11S5 10.7 5 15a7 7 0 0 0 7 7z"/></svg>`;
      }
      return `<svg viewBox="0 0 24 24" fill="none" ${stroke} ${style}><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 3.5 1 9.8a7 7 0 0 1-10 8.2z"/><path d="M9 22v-4h4"/></svg>`;
    };

    const getWaterSvgPrint = () => {
      const stroke = `stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"`;
      const style = `style="display:inline-block; vertical-align:middle; margin-right:0.6mm; width:7pt; height:7pt;"`;
      return `<svg viewBox="0 0 24 24" fill="none" ${stroke} ${style}><path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-11-7-11S5 10.7 5 15a7 7 0 0 0 7 7z"/></svg>`;
    };

    const getSunSvgPrint = () => {
      const stroke = `stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"`;
      const style = `style="display:inline-block; vertical-align:middle; margin-right:0.6mm; width:7pt; height:7pt;"`;
      return `<svg viewBox="0 0 24 24" fill="none" ${stroke} ${style}><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>`;
    };

    const getCareInfoPrint = (cat: string) => {
      const k = cat?.toLowerCase() || '';
      if (k === 'indoor')       return { water: `${getWaterSvgPrint()} Low`,    sun: `${getSunSvgPrint()} Indirect` };
      if (k === 'outdoor')      return { water: `${getWaterSvgPrint()} High`,   sun: `${getSunSvgPrint()} Full`  };
      return null;
    };
    const carePrint = getCareInfoPrint(product.category || '');

    const html = `
      <html><head><title>Label</title>
      <style>
        @page { size: 2in 1in; margin: 0; }
        * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body { width:2in; height:1in; font-family: Arial, sans-serif; overflow:hidden; background:white; color:black; }
        .label {
          width: 2in; height: 1in;
          display: flex; flex-direction: row;
          border: 0.3mm solid #ccc;
          padding-left: 4mm;
        }
        /* MAIN — product info */
        .main {
          flex: 1; padding: 0.8mm 1.2mm;
          display: flex; flex-direction: column; justify-content: space-between;
          overflow: hidden;
        }
        .store { font-size: 6.5pt; font-weight:900; font-style: italic; text-transform:uppercase; letter-spacing:0.1px; line-height:1; color:#000; white-space: nowrap; }
        .cat-badge {
          display: inline-flex; align-items: center;
          font-size: 5pt; font-weight: 800;
          color: #000; margin-top: 1mm;
          text-transform: uppercase;
        }
        .product-name { 
          font-size: ${isPlant ? '8.5pt' : '11.5pt'}; font-weight:900; font-style: italic; line-height:1.1; color:#000; margin-top: ${isPlant ? '0.2mm' : '0.8mm'};
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
        }
        .mrp { font-size: ${isPlant ? '11pt' : '14.5pt'}; font-weight:900; color:#000; letter-spacing:-0.5px; margin-top: ${isPlant ? '0.2mm' : '0.8mm'}; line-height:1; }
        .care { display:flex; gap:3.5mm; margin-top:0.3mm; }
        .care span { 
          display: inline-flex; align-items: center;
          font-size: 4.8pt; font-weight: 700; color:#000; line-height:1; 
        }
        .barcode-wrap { margin-top: auto; text-align: left; }
        .barcode-wrap img { max-width:100%; height:auto; display:block; }
        /* RIGHT — QR block */
        .right {
          width: 18mm; flex-shrink:0;
          display: flex; flex-direction:column; align-items:center; justify-content:center;
          padding: 1mm; border-left: 0.3mm solid #e2e8f0; gap: 1mm;
        }
        .right img { width:15mm; height:15mm; }
        .right p { font-size:4pt; color:#aaa; text-align:center; }
        .sku { font-size:4pt; color:#666; text-align:center; margin-top:0.3mm; line-height:1; }
      </style></head>
      <body>
      <div class="label">
        <div class="main">
          <div>
            <div class="store">Vrindavan Garden Center</div>
            ${['indoor', 'outdoor'].includes(product.category?.toLowerCase() || '') ? `<div class="cat-badge">${getCategorySvgPrint(product.category)} ${product.category}</div>` : ''}
            <div class="product-name">${product.name}</div>
            <div class="mrp">₹${product.price}</div>
            ${carePrint ? `<div class="care"><span>${carePrint.water}</span><span>${carePrint.sun}</span></div>` : ''}
          </div>
          <div class="barcode-wrap">
            ${barcodeImgSrc ? `<img src="${barcodeImgSrc}" />` : ''}
            <div class="sku">${product.sku}</div>
          </div>
        </div>
        <div class="right">
          ${siteUrl ? `<img src="${await QRCode.toDataURL(siteUrl, { width: 80, margin: 0 })}" />` : ''}
          <p>vrindavangardens.in</p>
        </div>
      </div>
      </body></html>`;

    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
    iframe.contentWindow!.document.open();
    iframe.contentWindow!.document.write(html);
    iframe.contentWindow!.document.close();
    iframe.onload = () => setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      document.body.removeChild(iframe);
    }, 300);
  };

  if (!product) return null;

  const catCfg = getCategoryCfg(product.category || '');
  const care   = getCareInfo(product.category || '');

  // Preview: 2:1 ratio at 2× scale = 384×192px
  return (
    <div className="flex flex-col items-center gap-4">
      {/* ── 2×1 Preview (scaled up 2× for readability) ── */}
      <div
        className="bg-white border border-gray-300 shadow-lg flex flex-row overflow-hidden"
        style={{ width: '384px', height: '192px', borderRadius: '6px', paddingLeft: '32px' }}
      >

        {/* Main content */}
        <div className="flex flex-col justify-between flex-1 p-3 overflow-hidden">
          <div>
            <p className="font-black uppercase tracking-wide whitespace-nowrap italic" style={{ fontSize: '11px', color: '#166534' }}>
              Vrindavan Garden Center
            </p>
            {['indoor', 'outdoor'].includes(product.category?.toLowerCase() || '') && (
              <span
                className="inline-block font-bold rounded-full px-2 py-0.5 mt-1"
                style={{ fontSize: '8px', background: catCfg.bg, color: catCfg.color }}
              >
                {catCfg.emoji} {product.category}
              </span>
            )}
            <p className="font-black leading-tight mt-1 line-clamp-2 italic" style={{ fontSize: '18px' }}>
              {product.name}
            </p>
            <p className="font-black" style={{ fontSize: '20px', letterSpacing: '-0.5px' }}>
              ₹{product.price}
            </p>
            {care && (
              <div className="flex gap-1.5 mt-1">
                <span className="rounded-full px-2 py-0.5" style={{ fontSize: '7px', background: '#f1f5f9', color: '#334155' }}>
                  {care.water}
                </span>
                <span className="rounded-full px-2 py-0.5" style={{ fontSize: '7px', background: '#f1f5f9', color: '#334155' }}>
                  {care.sun}
                </span>
              </div>
            )}
          </div>
          <div>
            <canvas ref={barcodeRef} style={{ height: '24px', maxWidth: '100%' }} />
            <p style={{ fontSize: '7px', color: '#aaa' }}>{product.sku}</p>
          </div>
        </div>

        {/* QR side panel */}
        <div
          className="flex flex-col items-center justify-center gap-1 p-2"
          style={{ width: '80px', flexShrink: 0, borderLeft: '1px solid #e2e8f0' }}
        >
          {qrDataUrl
            ? <img src={qrDataUrl} alt="QR" style={{ width: '60px', height: '60px' }} />
            : <div style={{ width: 60, height: 60, background: '#f1f5f9' }} />
          }
          <p style={{ fontSize: '6px', color: '#aaa', textAlign: 'center' }}>vrindavangardens.in</p>
        </div>
      </div>

      <p className="text-xs text-gray-400">Preview (2" × 1" label)</p>

      <button
        onClick={handlePrint}
        className="py-2 px-6 text-sm font-semibold text-white rounded-xl transition-all hover:opacity-90 shadow"
        style={{ background: 'linear-gradient(135deg,#166534,#22c55e)' }}
      >
        🖨️ Print Label
      </button>
    </div>
  );
}
