import React, { useState } from 'react';
import { X, MessageCircle, FileText, Mail } from 'lucide-react';
import { Transaction, Business, Product } from '../types';
import { format } from 'date-fns';
import { formatCurrency, cn } from '../lib/utils';

interface ReceiptModalProps {
  transaction: Transaction;
  business: Business;
  product?: Product;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  onClose: () => void;
}

export function ReceiptModal({ transaction, business, product, customerName, customerPhone, customerEmail, onClose }: ReceiptModalProps) {
  const [whatsappNumber, setWhatsappNumber] = useState(customerPhone || '');
  const [emailAddress, setEmailAddress] = useState(customerEmail || '');

  const generateReceiptText = () => {
    let text = `*${business.name}*\n`;
    if (business.location) text += `${business.location}\n`;
    if (business.phone) text += `Tel: ${business.phone}\n`;
    text += `------------------------\n`;
    text += `Receipt: ${transaction.id.substring(0, 8).toUpperCase()}\n`;
    text += `Date: ${format(new Date(transaction.date), 'dd MMM yyyy, HH:mm')}\n`;
    text += `Payment: ${transaction.paymentType.toUpperCase()}\n`;
    
    if (transaction.paymentType === 'credit') {
      if (customerName) text += `Customer: ${customerName}\n`;
      if (whatsappNumber) text += `Phone: ${whatsappNumber}\n`;
      if (transaction.dueDate) text += `Due Date: ${format(new Date(transaction.dueDate), 'dd MMM yyyy')}\n`;
    } else if (customerName) {
      text += `Customer: ${customerName}\n`;
    }
    
    text += `------------------------\n`;
    
    if (transaction.items && transaction.items.length > 0) {
      transaction.items.forEach(item => {
        text += `${item.quantity}x ${item.name} - ${formatCurrency(item.price * item.quantity)}\n`;
      });
    } else {
      const itemName = product ? product.name : (transaction.note || 'General Sale');
      const qty = transaction.quantity || 1;
      text += `${qty}x ${itemName} - ${formatCurrency(transaction.sales)}\n`;
    }
    
    text += `------------------------\n`;
    text += `*TOTAL: ${formatCurrency(transaction.sales)}*\n\n`;
    text += business.receiptFooter || `Thank you for your business!`;

    return text;
  };

  const handleWhatsAppShare = () => {
    if (!whatsappNumber) {
      alert('Please enter a WhatsApp number');
      return;
    }

    // Format number: 0712345678 -> 256712345678
    let formattedNumber = whatsappNumber.replace(/\\D/g, '');
    if (formattedNumber.startsWith('0')) {
      formattedNumber = '256' + formattedNumber.substring(1);
    }

    const text = generateReceiptText();
    const waUrl = `https://wa.me/${formattedNumber}?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
  };

  const handleEmailShare = () => {
    if (!emailAddress) {
      alert('Please enter an email address');
      return;
    }

    // Remove markdown asterisks for email fallback format
    const text = generateReceiptText().replace(/\\*/g, '');
    const subject = `Receipt from ${business.name}`;
    const mailtoUrl = `mailto:${emailAddress}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    window.open(mailtoUrl, '_blank');
  };

  const design = business.receiptDesign || 'classic';

  const wrapperClass = design === 'classic' 
    ? "bg-white text-black w-full max-w-sm p-6 rounded-lg shadow-sm font-mono text-sm border border-gray-200"
    : design === 'modern'
    ? "bg-white text-black w-full max-w-sm p-6 rounded-xl shadow-md font-sans text-sm border border-gray-200"
    : "bg-white text-black w-full max-w-sm p-6 rounded-sm shadow-sm font-sans text-sm border border-gray-100";

  const dividerClass = design === 'classic'
    ? "border-t border-dashed border-gray-400 py-3 my-3"
    : design === 'modern'
    ? "border-t border-solid border-gray-200 py-3 my-3"
    : "border-t border-solid border-gray-100 py-2 my-2";

  const headerClass = design === 'classic'
    ? "text-2xl font-black uppercase text-black"
    : design === 'modern'
    ? "text-2xl font-bold tracking-tight text-gray-900"
    : "text-xl font-medium tracking-widest uppercase text-gray-800";

  const totalClass = design === 'classic'
    ? "flex justify-between font-black text-2xl text-black"
    : design === 'modern'
    ? "flex justify-between font-bold text-2xl text-gray-900 bg-gray-50 p-3 rounded-lg"
    : "flex justify-between font-semibold text-xl text-gray-900";

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-gray-900/50">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
            <FileText size={20} className="mr-2 text-blue-600 dark:text-blue-400" />
            Receipt Preview
          </h3>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1 bg-gray-100 dark:bg-gray-950 flex justify-center">
          {/* HTML Receipt */}
          <div 
            className={cn(wrapperClass, "print:shadow-none print:border-none print:m-0")} 
            style={{ 
              backgroundImage: 'none',
              fontWeight: business.receiptBold ? 'bold' : 'normal',
              fontStyle: business.receiptItalic ? 'italic' : 'normal'
            }}
          >
            <div 
              className="text-center mb-4" 
              style={{ 
                color: business.businessDetailsFontColor || business.receiptFontColor || '#000000',
              }}
            >
              {business.logo && (
                <img src={business.logo} alt="Logo" className="w-16 h-16 mx-auto mb-2 object-contain" />
              )}
              <h2 
                className={headerClass} 
                style={{ 
                  color: business.businessDetailsFontColor || business.receiptFontColor || '#000000',
                  fontSize: business.businessDetailsFontSize === 'sm' ? '1.25rem' : 
                            business.businessDetailsFontSize === 'lg' ? '1.875rem' : 
                            business.businessDetailsFontSize === 'xl' ? '2.25rem' : '1.5rem'
                }}
              >
                {business.name}
              </h2>
              {business.location && (
                <p 
                  className="font-bold"
                  style={{
                    fontSize: business.businessDetailsFontSize === 'sm' ? '0.875rem' : 
                              business.businessDetailsFontSize === 'lg' ? '1.125rem' : 
                              business.businessDetailsFontSize === 'xl' ? '1.25rem' : '1rem'
                  }}
                >
                  {business.location}
                </p>
              )}
              {business.phone && (
                <p 
                  className="font-bold"
                  style={{
                    fontSize: business.businessDetailsFontSize === 'sm' ? '0.875rem' : 
                              business.businessDetailsFontSize === 'lg' ? '1.125rem' : 
                              business.businessDetailsFontSize === 'xl' ? '1.25rem' : '1rem'
                  }}
                >
                  Tel: {business.phone}
                </p>
              )}
            </div>
            
            <div 
              className={`${dividerClass} text-left font-bold`}
              style={{ 
                color: business.receiptFontColor || '#000000',
                fontSize: business.receiptFontSize === 'sm' ? '0.875rem' : 
                          business.receiptFontSize === 'lg' ? '1.125rem' : 
                          business.receiptFontSize === 'xl' ? '1.25rem' : '1rem'
              }}
            >
              <p>Receipt: {transaction.id.substring(0, 8).toUpperCase()}</p>
              <p>Date: {format(new Date(transaction.date), 'dd MMM yyyy, HH:mm')}</p>
              <p>Payment: <span className="font-black">{transaction.paymentType.toUpperCase()}</span></p>
              
              {transaction.paymentType === 'credit' && (
                <>
                  {customerName && <p>Customer: {customerName}</p>}
                  {whatsappNumber && <p>Phone: {whatsappNumber}</p>}
                  {emailAddress && <p>Email: {emailAddress}</p>}
                  {transaction.dueDate && <p>Due Date: <span className="font-black text-red-600">{format(new Date(transaction.dueDate), 'dd MMM yyyy')}</span></p>}
                </>
              )}
              {transaction.paymentType === 'cash' && customerName && (
                <p>Customer: {customerName}</p>
              )}
            </div>

            <div 
              className={dividerClass}
              style={{ 
                color: business.receiptFontColor || '#000000',
                fontSize: business.receiptFontSize === 'sm' ? '0.875rem' : 
                          business.receiptFontSize === 'lg' ? '1.125rem' : 
                          business.receiptFontSize === 'xl' ? '1.25rem' : '1rem'
              }}
            >
              <div className="flex justify-between font-bold mb-3 border-b border-gray-300 pb-1" style={{ borderColor: business.receiptFontColor || '#d1d5db' }}>
                <span>Item</span>
                <span>Amount</span>
              </div>
              {transaction.items && transaction.items.length > 0 ? (
                transaction.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between mb-2">
                    <span className="pr-2 font-bold">{item.quantity}x {item.name}</span>
                    <span className="font-bold">{formatCurrency(item.price * item.quantity)}</span>
                  </div>
                ))
              ) : (
                <div className="flex justify-between mb-2">
                  <span className="pr-2 font-bold">{transaction.quantity || 1}x {product ? product.name : (transaction.note || 'General Sale')}</span>
                  <span className="font-bold">{formatCurrency(transaction.sales)}</span>
                </div>
              )}
            </div>

            <div className={`${dividerClass} pt-3 mt-3`}>
              <div 
                className={totalClass}
                style={{ 
                  color: business.receiptFontColor || '#000000',
                  fontSize: business.receiptFontSize === 'sm' ? '1.25rem' : 
                            business.receiptFontSize === 'lg' ? '1.875rem' : 
                            business.receiptFontSize === 'xl' ? '2.25rem' : '1.5rem'
                }}
              >
                <span>TOTAL</span>
                <span>{formatCurrency(transaction.sales)}</span>
              </div>
            </div>

            <div className="text-center mt-8 text-sm font-medium" style={{ color: business.receiptFontColor || '#1f2937' }}>
              <p>{business.receiptFooter || 'Thank you for your business!'}</p>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-4">
          <div className="space-y-4 max-h-[30vh] overflow-y-auto">
            <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 space-y-3 bg-gray-50 dark:bg-gray-900/50">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">WhatsApp Number</label>
                <div className="flex space-x-2">
                  <input
                    type="tel"
                    maxLength={10}
                    value={whatsappNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\\D/g, '');
                      if (val.length <= 10) setWhatsappNumber(val);
                    }}
                    placeholder="e.g. 0712345678"
                    className="flex-1 px-4 py-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-900 dark:text-white"
                  />
                </div>
                <p className="text-[10px] text-gray-500 dark:text-gray-400">10 digits max (e.g. 0712345678 will be converted to 256712345678)</p>
              </div>

              <div className="flex pt-1">
                <button
                  onClick={handleWhatsAppShare}
                  className="w-full py-3 px-4 bg-green-600 text-white font-medium rounded-xl hover:bg-green-700 transition-colors flex items-center justify-center shadow-sm shadow-green-600/20"
                >
                  <MessageCircle size={18} className="mr-2" />
                  Send via WhatsApp
                </button>
              </div>
            </div>

            <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 space-y-3 bg-gray-50 dark:bg-gray-900/50">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Email Address</label>
                <div className="flex space-x-2">
                  <input
                    type="email"
                    value={emailAddress}
                    onChange={(e) => setEmailAddress(e.target.value)}
                    placeholder="customer@example.com"
                    className="flex-1 px-4 py-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex pt-1">
                <button
                  onClick={handleEmailShare}
                  className="w-full py-3 px-4 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center shadow-sm shadow-blue-600/20"
                >
                  <Mail size={18} className="mr-2" />
                  Send via Email
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
