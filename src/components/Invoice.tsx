import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Party, CartItem } from '@/lib/types';

const numberToWords = (num: number): string => {
  const a = ['','One ','Two ','Three ','Four ', 'Five ','Six ','Seven ','Eight ','Nine ','Ten ','Eleven ','Twelve ','Thirteen ','Fourteen ','Fifteen ','Sixteen ','Seventeen ','Eighteen ','Nineteen '];
  const b = ['', '', 'Twenty','Thirty','Forty','Fifty', 'Sixty','Seventy','Eighty','Ninety'];
  if (num === 0) return 'Zero Rupees Only';
  let str = ''; let n = Math.floor(num);
  if (n > 9999999) { str += numberToWords(Math.floor(n/10000000)).replace(' Rupees Only','') + ' Crore '; n %= 10000000; }
  if (n > 99999) { str += numberToWords(Math.floor(n/100000)).replace(' Rupees Only','') + ' Lakh '; n %= 100000; }
  if (n > 999) { str += numberToWords(Math.floor(n/1000)).replace(' Rupees Only','') + ' Thousand '; n %= 1000; }
  if (n > 99) { str += numberToWords(Math.floor(n/100)).replace(' Rupees Only','') + ' Hundred '; n %= 100; }
  if (n > 0) {
    if (n < 20) str += a[n];
    else str += b[Math.floor(n/10)] + ' ' + a[n%10];
  }
  return (str.trim() + ' Rupees Only').replace(/\s+/g, ' ');
};

interface InvoiceProps {
  cart: CartItem[];
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  paymentMethod: string;
  invoiceNo: string;
  customer: Party | undefined;
  status: string;
  onClose: () => void;
  date?: string; // Add optional date for historic invoices
}

export default function Invoice({ cart, subtotal, discount, taxRate, taxAmount, total, paymentMethod, invoiceNo, customer, status, onClose, date }: InvoiceProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const generatePdfBlob = async () => {
    if (!invoiceRef.current) return null;
    const canvas = await html2canvas(invoiceRef.current, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    return pdf.output('blob');
  };

  const downloadPDF = async () => {
    if (!invoiceRef.current) return;
    setIsGeneratingPdf(true);
    try {
      const blob = await generatePdfBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Invoice_${customer?.name?.replace(/\s+/g, '_') || 'Customer'}_${Date.now()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const shareOnWhatsApp = async () => {
    if (!customer?.phone) return;
    setIsGeneratingPdf(true);
    try {
      const blob = await generatePdfBlob();
      if (!blob) return;
      const file = new File([blob], `Invoice_${invoiceNo}.pdf`, { type: 'application/pdf' });
      
      const textMsg = `Hello ${customer.name},\n\nHere is your invoice from Vrindavan Garden Center.\nTotal: ₹${total.toFixed(2)}\n\nThank you for your business!`;
      
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Invoice ${invoiceNo}`,
          text: textMsg,
          files: [file]
        });
      } else {
        // Fallback for Desktop/unsupported browsers
        downloadPDF();
        alert('Your browser does not support direct PDF sharing to WhatsApp. The PDF has been downloaded. Please attach it manually in the WhatsApp window that opens.');
        window.open(`https://wa.me/91${customer.phone.replace(/\D/g, '')}?text=${encodeURIComponent(textMsg)}`, '_blank');
      }
    } catch (error) {
      console.error('Error sharing to WhatsApp:', error);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const printThermal = () => {
    const printWindow = window.open('', '', 'width=300,height=600');
    if (!printWindow) return;
    
    const html = `
      <html>
      <head>
        <title>Receipt</title>
        <style>
          body { font-family: monospace; width: 80mm; margin: 0; padding: 10px; font-size: 12px; }
          .center { text-align: center; }
          .right { text-align: right; }
          .bold { font-weight: bold; }
          table { width: 100%; border-collapse: collapse; margin: 10px 0; }
          th, td { padding: 4px 0; text-align: left; }
          th { border-bottom: 1px dashed #000; }
          .line { border-bottom: 1px dashed #000; margin: 5px 0; }
        </style>
      </head>
      <body>
        <div class="center" style="margin-bottom: 5px;">
          <img src="/logo.png" style="max-width: 50px; max-height: 50px; object-fit: contain;" onerror="this.style.display='none'"/>
        </div>
        <div class="center bold" style="font-size:16px;">VRINDAVAN</div>
        <div class="center" style="font-size:10px; margin-bottom: 10px;">Garden Center</div>
        <div class="center">Invoice: ${invoiceNo}</div>
        <div class="center">${date ? new Date(date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
        ${customer ? `<div class="line"></div><div>Customer: ${customer.name}<br>Ph: ${customer.phone}</div>` : ''}
        <div class="line"></div>
        <table>
          <tr><th>Item</th><th class="center">Qty</th><th class="right">Total</th></tr>
          ${cart.map(i => `<tr><td>${i.name}</td><td class="center">${i.qty}</td><td class="right">Rs ${(i.price * i.qty).toFixed(2)}</td></tr>`).join('')}
        </table>
        <div class="line"></div>
        <div class="right">Subtotal: Rs ${subtotal.toFixed(2)}</div>
        ${discount > 0 ? `<div class="right">Discount: -Rs ${discount.toFixed(2)}</div>` : ''}
        ${taxRate > 0 ? `<div class="right">Tax (${taxRate}%): Rs ${taxAmount.toFixed(2)}</div>` : ''}
        <div class="right bold" style="font-size:14px; margin-top:5px;">Total: Rs ${total.toFixed(2)}</div>
        <div class="right">Paid via: ${paymentMethod}</div>
        <div class="line"></div>
        <div class="center bold" style="margin-top:10px;">Thank You!</div>
      </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const displayDate = date ? new Date(date) : new Date();

  return (
    <div className="flex flex-col" style={{ maxHeight: '75vh' }}>
      <div className="flex-1 overflow-auto bg-slate-100 rounded-xl border border-slate-200">
        <div ref={invoiceRef} className="p-10 mx-auto" style={{ width: '794px', minHeight: '1123px', backgroundColor: '#ffffff', color: '#000000', fontFamily: 'Arial, Helvetica, sans-serif', boxSizing: 'border-box' }}>
          
          {/* Header */}
        <div className="flex justify-between items-start mb-10 pb-6" style={{ borderBottom: '3px solid #166534' }}>
          <div className="flex flex-col">
            <h2 className="text-3xl font-black tracking-tight" style={{ color: '#166534' }}>Vrindavan Garden Center</h2>
            <p className="text-sm mt-1" style={{ color: '#4b5563' }}>Phone: +91 9767126970</p>
            <p className="text-sm" style={{ color: '#4b5563' }}>Pune, Maharashtra</p>
          </div>
          <div className="flex flex-col items-end">
            <img src="/logo.png" style={{ width: '65px', height: '65px', objectFit: 'contain', marginBottom: '8px' }} onError={(e) => e.currentTarget.style.display='none'} />
            <h3 className="text-xl font-black uppercase tracking-widest" style={{ color: '#22c55e' }}>Tax Invoice</h3>
          </div>
        </div>

        {/* Details Section */}
        <div className="flex justify-between mb-10 p-5 rounded-xl" style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
          <div className="w-1/2 pr-4">
            <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: '#166534' }}>Billed To</p>
            <p className="font-bold text-lg" style={{ color: '#0f172a' }}>{customer?.name || 'Cash Customer'}</p>
            {customer?.phone && <p className="text-sm mt-1" style={{ color: '#334155' }}>{customer.phone}</p>}
            {customer?.address && <p className="text-sm mt-1" style={{ color: '#334155' }}>{customer.address}</p>}
          </div>
          <div className="w-1/2 pl-4 text-right">
            <div className="inline-block text-left">
              <div className="flex justify-between gap-8 mb-2 text-sm">
                <span className="font-semibold" style={{ color: '#15803d' }}>Invoice No:</span>
                <span className="font-bold" style={{ color: '#0f172a' }}>{invoiceNo || `INV-${String(Date.now()).slice(-6)}`}</span>
              </div>
              <div className="flex justify-between gap-8 mb-2 text-sm">
                <span className="font-semibold" style={{ color: '#15803d' }}>Date:</span>
                <span className="font-bold" style={{ color: '#0f172a' }}>{displayDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
              </div>
              <div className="flex justify-between gap-8 text-sm">
                <span className="font-semibold" style={{ color: '#15803d' }}>Payment:</span>
                <span className="font-bold" style={{ color: '#0f172a' }}>{paymentMethod}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <table className="w-full mb-10 text-sm overflow-hidden rounded-lg" style={{ borderCollapse: 'collapse', border: '1px solid #dcfce7' }}>
          <thead>
            <tr style={{ backgroundColor: '#166534' }}>
              <th className="py-3 px-3 text-left font-bold uppercase tracking-wider text-xs" style={{ color: '#ffffff' }}>#</th>
              <th className="py-3 px-3 text-left font-bold uppercase tracking-wider text-xs" style={{ color: '#ffffff' }}>Item Description</th>
              <th className="py-3 px-3 text-center font-bold uppercase tracking-wider text-xs" style={{ color: '#ffffff' }}>Qty</th>
              <th className="py-3 px-3 text-right font-bold uppercase tracking-wider text-xs" style={{ color: '#ffffff' }}>Rate</th>
              <th className="py-3 px-3 text-right font-bold uppercase tracking-wider text-xs" style={{ color: '#ffffff' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {cart.map((item, idx) => (
              <tr key={item.id} style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                <td className="py-3 px-3" style={{ borderBottom: '1px solid #e2e8f0', color: '#475569' }}>{idx + 1}</td>
                <td className="py-3 px-3 font-semibold" style={{ borderBottom: '1px solid #e2e8f0', color: '#0f172a' }}>{item.name}</td>
                <td className="py-3 px-3 text-center" style={{ borderBottom: '1px solid #e2e8f0', color: '#475569' }}>{item.qty}</td>
                <td className="py-3 px-3 text-right" style={{ borderBottom: '1px solid #e2e8f0', color: '#475569' }}>₹ {Number(item.price).toFixed(2)}</td>
                <td className="py-3 px-3 text-right font-bold" style={{ borderBottom: '1px solid #e2e8f0', color: '#0f172a' }}>₹ {(item.price * item.qty).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Footer */}
        <div className="flex justify-between items-start mt-8">
          <div className="w-1/2 pr-10">
            <div className="p-4 rounded-xl mb-6" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: '#166534' }}>Amount in Words</p>
              <p className="text-sm font-bold" style={{ color: '#0f172a' }}>{numberToWords(Math.round(total))}</p>
            </div>
            
            <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: '#94a3b8' }}>Terms & Conditions</p>
            <p className="text-xs" style={{ color: '#64748b' }}>Goods once sold will not be taken back.<br/>Thank you for your business.</p>
          </div>
          
          <div className="w-1/2 pl-10">
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between">
                <span style={{ color: '#475569' }}>Subtotal</span>
                <span className="font-semibold" style={{ color: '#0f172a' }}>₹ {subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between">
                  <span style={{ color: '#475569' }}>Discount</span>
                  <span className="font-semibold" style={{ color: '#ef4444' }}>-₹ {discount.toFixed(2)}</span>
                </div>
              )}
              {taxAmount > 0 && (
                <div className="flex justify-between">
                  <span style={{ color: '#475569' }}>Tax ({taxRate}%)</span>
                  <span className="font-semibold" style={{ color: '#0f172a' }}>+₹ {taxAmount.toFixed(2)}</span>
                </div>
              )}
              
              <div className="flex justify-between items-center py-3 mt-2 rounded-lg px-3" style={{ backgroundColor: '#166534' }}>
                <span className="font-bold text-base" style={{ color: '#ffffff' }}>Total</span>
                <span className="font-black text-lg" style={{ color: '#ffffff' }}>₹ {total.toFixed(2)}</span>
              </div>
              
              <div className="flex justify-between mt-3 px-1">
                <span style={{ color: '#475569' }}>Received</span>
                <span className="font-semibold" style={{ color: '#22c55e' }}>₹ {(status === 'Paid' ? total : 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between px-1">
                <span style={{ color: '#475569' }}>Balance Due</span>
                <span className="font-bold" style={{ color: status === 'Paid' ? '#64748b' : '#ef4444' }}>₹ {(status === 'Paid' ? 0 : total).toFixed(2)}</span>
              </div>
            </div>
            
            <div className="mt-16 text-right">
              <div className="inline-block pt-2 px-4" style={{ borderTop: '2px solid #166534' }}>
                <p className="font-bold text-sm" style={{ color: '#0f172a' }}>Authorized Signatory</p>
                <p className="text-xs mt-1" style={{ color: '#166534' }}>Vrindavan Garden Center</p>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
      <div className="flex-shrink-0 mt-4 flex justify-center gap-2 pt-2 pb-2">
        <button onClick={onClose} className="px-4 py-2 rounded-xl text-xs border text-gray-500 hover:bg-gray-50">Close</button>
        {customer?.phone && (
          <button 
            onClick={shareOnWhatsApp} 
            disabled={isGeneratingPdf}
            className="px-4 py-2 rounded-xl text-xs text-white disabled:opacity-70 flex items-center gap-1" 
            style={{ background: '#25D366' }}
            title="Share PDF via WhatsApp"
          >
            {isGeneratingPdf ? 'Wait...' : 'WhatsApp PDF'}
          </button>
        )}
        <button 
          onClick={printThermal} 
          className="px-4 py-2 rounded-xl text-xs bg-slate-900 text-white"
        >
          Print Receipt
        </button>
        <button 
          onClick={downloadPDF} 
          disabled={isGeneratingPdf}
          className="px-4 py-2 rounded-xl text-xs text-white disabled:opacity-70 flex items-center gap-1" 
          style={{ background: '#7c3aed' }}
        >
          {isGeneratingPdf ? 'Generating...' : 'A4 PDF'}
        </button>
      </div>
    </div>
  );
}
