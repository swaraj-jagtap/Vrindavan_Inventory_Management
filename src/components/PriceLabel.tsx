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
  if (k === 'pots')         return { water: '💧 Medium', sun: '🌤 Partial'   };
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

    let barcodeImgSrc = '';
    if (product.sku) {
      const tmp = document.createElement('canvas');
      try {
        JsBarcode(tmp, product.sku, {
          format: 'CODE128', lineColor: '#000', width: 1.5, height: 22,
          displayValue: false, margin: 0,
        });
        barcodeImgSrc = tmp.toDataURL('image/png');
      } catch {}
    }

    const siteUrl = 'https://www.vrindavangardens.in/';
    const catCfg = getCategoryCfg(product.category || '');
    const care   = getCareInfo(product.category || '');

    const html = `
      <html><head><title>Label</title>
      <style>
        @page { size: 2in 1in; margin: 0; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { width:2in; height:1in; font-family: Arial, sans-serif; overflow:hidden; background:white; }
        .label {
          width: 2in; height: 1in;
          display: flex; flex-direction: row;
          border: 0.3mm solid #ccc;
        }
        /* MAIN — product info */
        .main {
          flex: 1; padding: 1.2mm 1.5mm;
          display: flex; flex-direction: column; justify-content: space-between;
          overflow: hidden;
        }
        .store { font-size: 5pt; font-weight:900; text-transform:uppercase; letter-spacing:0.3px; color:#166534; }
        .cat-badge {
          display:inline-block; font-size:5pt; font-weight:700;
          padding: 0.3mm 1.5mm; border-radius: 99px;
          background:${catCfg.bg}; color:${catCfg.color}; margin-top:0.5mm;
        }
        .product-name { font-size:9pt; font-weight:900; line-height:1.1; color:#000; margin-top:0.5mm; }
        .mrp { font-size:11pt; font-weight:900; color:#000; letter-spacing:-0.5px; }
        .care { display:flex; gap:2mm; margin-top:0.5mm; }
        .care span { font-size:5pt; background:#f1f5f9; padding:0.3mm 1mm; border-radius:99px; color:#334155; }
        .barcode-wrap { margin-top: auto; }
        .barcode-wrap img { max-width:100%; height:auto; }
        /* RIGHT — QR block */
        .right {
          width: 18mm; flex-shrink:0;
          display: flex; flex-direction:column; align-items:center; justify-content:center;
          padding: 1mm; border-left: 0.3mm solid #e2e8f0; gap: 1mm;
        }
        .right img { width:15mm; height:15mm; }
        .right p { font-size:4pt; color:#aaa; text-align:center; }
        .sku { font-size:5pt; color:#888; text-align:center; margin-top:0.5mm; }
      </style></head>
      <body>
      <div class="label">
        <div class="main">
          <div>
            <div class="store">Vrindavan Garden Center</div>
            <div class="cat-badge">${catCfg.emoji} ${product.category || 'General'}</div>
            <div class="product-name">${product.name}</div>
            <div class="mrp">₹${product.price}</div>
            ${care ? `<div class="care"><span>${care.water}</span><span>${care.sun}</span></div>` : ''}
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
        style={{ width: '384px', height: '192px', borderRadius: '6px' }}
      >

        {/* Main content */}
        <div className="flex flex-col justify-between flex-1 p-3 overflow-hidden">
          <div>
            <p className="font-black uppercase tracking-wide" style={{ fontSize: '9px', color: '#166534' }}>
              Vrindavan Garden Center
            </p>
            <span
              className="inline-block font-bold rounded-full px-2 py-0.5 mt-1"
              style={{ fontSize: '8px', background: catCfg.bg, color: catCfg.color }}
            >
              {catCfg.emoji} {product.category || 'General'}
            </span>
            <p className="font-black leading-tight mt-1" style={{ fontSize: '16px' }}>
              {product.name}
            </p>
            <p className="font-black" style={{ fontSize: '18px', letterSpacing: '-0.5px' }}>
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
