import React, { useRef } from 'react';
import { Debt, Business } from '../store/useStore';
import { X, Download, MessageCircle, Printer } from 'lucide-react';
import html2pdf from 'html2pdf.js';

interface InvoiceModalProps {
  debt: Debt;
  business: Business;
  onClose: () => void;
}

export function InvoiceModal({ debt, business, onClose }: InvoiceModalProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    if (!invoiceRef.current) return;
    
    // Add a class to body to hide everything else
    document.body.classList.add('print-mode');
    
    // Create a temporary div for printing
    const printContainer = document.createElement('div');
    printContainer.id = 'print-container';
    printContainer.innerHTML = invoiceRef.current.innerHTML;
    
    // Copy the styles
    const computedStyle = window.getComputedStyle(invoiceRef.current);
    printContainer.style.color = computedStyle.color;
    printContainer.style.fontSize = computedStyle.fontSize;
    printContainer.style.fontFamily = computedStyle.fontFamily;
    printContainer.style.backgroundColor = '#ffffff';

    document.body.appendChild(printContainer);
    
    setTimeout(() => {
      window.print();
      
      // Cleanup
      document.body.removeChild(printContainer);
      document.body.classList.remove('print-mode');
    }, 100);
  };

  const handleWhatsApp = () => {
    if (!debt.phone) {
      alert("No phone number associated with this record.");
      return;
    }
    const invoiceNumber = debt.id.slice(0, 6).toUpperCase();
    const dueDate = debt.dueDate ? new Date(debt.dueDate).toLocaleDateString() : 'N/A';
    
    const message = `*INVOICE: ${business.name}*
    
Hello ${debt.customerName || debt.name},
Here are your invoice details:

*Invoice Number:* ${invoiceNumber}
*Due Date:* ${dueDate}
*Total Amount Due:* UGX ${debt.amount.toLocaleString()}

Thank you for your business!`;

    const url = `https://wa.me/${debt.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleDownloadPdf = () => {
    if (invoiceRef.current) {
      const opt = {
        margin: 0.5,
        filename: `Invoice_${debt.id.slice(0, 6)}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in' as const, format: 'letter' as const, orientation: 'portrait' as const }
      };
      html2pdf().set(opt).from(invoiceRef.current).save();
    }
  };

  const quantity = debt.quantity || 1;
  const unitPrice = debt.amount / quantity;
  const subtotal = debt.amount;
  const invoiceNumber = debt.id.slice(0, 6).toUpperCase();
  const invoiceDate = new Date(debt.date).toLocaleDateString();
  const dueDate = debt.dueDate ? new Date(debt.dueDate).toLocaleDateString() : 'N/A';

  return (
    <div className="fixed inset-0 z-[100] flex flex-col justify-end sm:justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 print:hidden">
      <div className="bg-white dark:bg-gray-100 rounded-t-[2rem] sm:rounded-3xl w-full max-w-2xl mx-auto shadow-2xl animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300 max-h-[90vh] flex flex-col">
        {/* Header Actions */}
        <div className="flex justify-between items-center p-6 border-b border-gray-100">
          <h3 className="text-xl font-bold text-gray-900">Invoice</h3>
          <div className="flex items-center gap-3">
            <button onClick={handlePrint} className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-colors" title="Print Invoice">
              <Printer size={20} />
            </button>
            <button onClick={handleDownloadPdf} className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors" title="Download PDF">
              <Download size={20} />
            </button>
            <button onClick={handleWhatsApp} className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-xl transition-colors" title="Share via WhatsApp">
              <MessageCircle size={20} />
            </button>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors">
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Invoice Content */}
        <div className="p-8 overflow-y-auto" id="invoice-content">
          <div ref={invoiceRef} className="bg-white p-6 max-w-[800px] mx-auto text-gray-800 font-sans">
            {/* Header */}
            <div className="mb-6 border-b border-gray-100 pb-6 text-center sm:text-left flex flex-col sm:flex-row items-center sm:items-start justify-between">
              <div className="flex flex-col items-center sm:items-start">
                {business.logo && (
                  <img src={business.logo} alt="Business Logo" className="h-16 w-16 mb-4 object-contain shadow-sm rounded-lg" />
                )}
                <h1 className="text-4xl font-black text-gray-900 mb-2">INVOICE</h1>
                <div className="text-sm space-y-1 text-gray-600 font-medium text-center sm:text-left">
                  <p className="text-lg font-bold text-gray-900">{business.name}</p>
                  {business.location && <p>{business.location}</p>}
                  {business.district && <p>{business.district}</p>}
                  <p>Phone: {business.phone || 'N/A'}</p>
                </div>
              </div>
              <div className="text-center sm:text-right mt-6 sm:mt-0">
                <div className="text-sm text-gray-500 mb-2 font-bold uppercase tracking-widest">Bill To:</div>
                <div className="text-sm space-y-1 font-medium text-gray-700">
                  <p className="text-lg font-bold text-gray-900">{debt.customerName || debt.name}</p>
                  {debt.phone && <p>WhatsApp / Phone: {debt.phone}</p>}
                  {debt.email && <p>{debt.email}</p>}
                </div>
              </div>
            </div>

            {/* Invoice Details */}
            <div className="grid grid-cols-3 gap-6 mb-8 text-sm">
              <div>
                <span className="block text-gray-500 font-bold uppercase tracking-wider mb-1 text-[10px]">Invoice Number</span>
                <span className="font-bold text-gray-900">{invoiceNumber}</span>
              </div>
              <div>
                <span className="block text-gray-500 font-bold uppercase tracking-wider mb-1 text-[10px]">Invoice Date</span>
                <span className="font-bold text-gray-900">{invoiceDate}</span>
              </div>
              <div>
                <span className="block text-gray-500 font-bold uppercase tracking-wider mb-1 text-[10px]">Due Date</span>
                <span className="font-bold text-gray-900">{dueDate}</span>
              </div>
            </div>

            <div className="h-px bg-gray-200 my-6 w-full" />

            {/* Items Table */}
            <div className="mb-8">
              <h4 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider">Description of Services / Products</h4>
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 border-b-2 border-gray-200">
                  <tr>
                    <th className="py-3 px-4 font-bold text-gray-900 rounded-tl-lg">Item Description</th>
                    <th className="py-3 px-4 font-bold text-gray-900 text-right">Quantity</th>
                    <th className="py-3 px-4 font-bold text-gray-900 text-right">Unit Price</th>
                    <th className="py-3 px-4 font-bold text-gray-900 text-right rounded-tr-lg">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr>
                    <td className="py-4 px-4 font-medium text-gray-800">{debt.product || 'Service / Product'}</td>
                    <td className="py-4 px-4 text-right font-medium text-gray-800">{quantity}</td>
                    <td className="py-4 px-4 text-right font-medium text-gray-800">UGX {unitPrice.toLocaleString()}</td>
                    <td className="py-4 px-4 text-right font-bold text-gray-900">UGX {subtotal.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>

              <div className="flex justify-end mt-4">
                <div className="w-64 space-y-3">
                  <div className="flex justify-between text-sm font-medium text-gray-600">
                    <span>Subtotal</span>
                    <span>UGX {subtotal.toLocaleString()}</span>
                  </div>
                  <div className="h-px bg-gray-200 my-1 w-full" />
                  <div className="flex justify-between text-base font-black text-gray-900">
                    <span>Total Amount Due</span>
                    <span>UGX {subtotal.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="h-px bg-gray-200 my-8 w-full" />

            {/* Payment Details */}
            <div className="mb-8 bg-gray-50 p-5 rounded-2xl">
              <h4 className="text-sm font-bold text-gray-900 mb-3 uppercase tracking-wider">Payment Details</h4>
              <ul className="text-sm space-y-2 font-medium text-gray-700">
                <li><span className="text-gray-500 w-32 inline-block">Payment Method:</span> MOBILE MONEY / Cash</li>
                <li><span className="text-gray-500 w-32 inline-block">Name:</span> {business.name}</li>
                <li><span className="text-gray-500 w-32 inline-block">Phone Number:</span> {business.phone || 'N/A'}</li>
                <li><span className="text-gray-500 w-32 inline-block">Payment Due By:</span> {dueDate}</li>
              </ul>
            </div>

            {/* Notes & Terms */}
            <div className="space-y-6 text-sm">
              <div>
                <h4 className="font-bold text-gray-900 mb-1 uppercase tracking-wider text-[10px]">Notes</h4>
                <p className="text-gray-600 font-medium leading-relaxed">Thank you for your business! Please make payment by the due date. Late payments may be subject to fees.</p>
              </div>
              <div>
                <h4 className="font-bold text-gray-900 mb-1 uppercase tracking-wider text-[10px]">Terms & Conditions</h4>
                <ul className="list-disc pl-5 text-gray-600 font-medium space-y-1">
                  <li>Payment is due within {debt.dueDate ? Math.max(0, Math.ceil((new Date(debt.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : 7} days.</li>
                  <li>Please contact us if you have any questions about this invoice.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
