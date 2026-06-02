import JsBarcode from 'jsbarcode';
import { jsPDF } from 'jspdf';

export const generateBarcodeDataUrl = async (sku: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    try {
      const canvas = document.createElement('canvas');
      JsBarcode(canvas, sku, {
        format: "CODE128",
        width: 3,
        height: 60,
        displayValue: true,
        fontSize: 14,
        margin: 5,
        fontOptions: "bold"
      });
      resolve(canvas.toDataURL("image/png"));
    } catch (e) {
      console.error(e);
      reject(e);
    }
  });
};

export const printBarcodeLabel = async (
  sku: string, 
  productName: string, 
  businessName: string, 
  location: string, 
  contact: string,
  logoUrl?: string
) => {
  return bulkPrintBarcodeLabels([{
    sku, productName, businessName, location, contact, logoUrl
  }]);
};

export const bulkPrintBarcodeLabels = async (items: {
  sku: string, 
  productName: string, 
  businessName: string, 
  location: string, 
  contact: string,
  logoUrl?: string
}[]) => {
  try {
    let pagesHtml = "";
    
    for (const item of items) {
      const { sku, productName, businessName, location, contact, logoUrl } = item;
      const dataUrl = await generateBarcodeDataUrl(sku);

      let logoHtml = "";
      if (logoUrl) {
        logoHtml = `<div style="text-align: center; margin-bottom: 2px;">
          <img src="${logoUrl}" style="max-height: 40px; width: auto;" alt="Logo" />
        </div>`;
      }

      pagesHtml += `
        <div class="label-page">
          ${logoHtml}
          <div class="business-name">${businessName}</div>
          <div class="location">${location || 'Address not set'}</div>
          ${contact ? `<div class="contact">Tel: ${contact}</div>` : ''}
          <div class="product-name">${productName}</div>
          <img class="barcode" src="${dataUrl}" alt="Barcode" />
        </div>
      `;
    }

    const htmlContent = `
      <html>
      <head>
        <title>Print Labels</title>
        <style>
          body { font-family: monospace; margin: 0; padding: 0; }
          .label-page { 
            text-align: center; 
            padding: 10px; 
            page-break-after: always;
          }
          .business-name { font-weight: bold; font-size: 14px; margin-bottom: 2px; }
          .location, .contact { font-size: 10px; margin-bottom: 2px; }
          .product-name { font-weight: bold; font-size: 12px; margin-top: 5px; margin-bottom: 5px; text-transform: uppercase; }
          .barcode { max-width: 100%; height: auto; }
          @page { margin: 0; }
        </style>
      </head>
      <body>
        ${pagesHtml}
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank', 'width=400,height=400');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 500);
    }
  } catch (err) {
    console.error("Failed to print barcode labels", err);
  }
};

export const downloadBarcodePDF = async (
  sku: string, 
  productName: string, 
  businessName: string, 
  location: string, 
  contact: string,
  logoUrl?: string
) => {
  try {
    const dataUrl = await generateBarcodeDataUrl(sku);

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Ensure solid white background for the entire A4 page
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight(), 'F');

    const pageWidth = doc.internal.pageSize.getWidth();
    let yPos = 40;

    // Draw a bounding box for the label to make it look like a physical label in the middle
    const labelWidth = 100;
    const labelHeight = 80;
    const labelX = (pageWidth - labelWidth) / 2;
    const labelY = yPos - 15;
    
    doc.setDrawColor(200, 200, 200); // Light gray border
    doc.setLineWidth(0.5);
    doc.rect(labelX, labelY, labelWidth, labelHeight);

    doc.setTextColor(0, 0, 0);

    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text(businessName.substring(0, 40), pageWidth / 2, yPos, { align: 'center' });
    yPos += 8;

    if (location) {
      doc.setFontSize(12);
      doc.setFont("helvetica", "normal");
      doc.text(location.substring(0, 50), pageWidth / 2, yPos, { align: 'center' });
      yPos += 6;
    }

    if (contact) {
      doc.setFontSize(12);
      doc.setFont("helvetica", "normal");
      doc.text(`Tel: ${contact}`, pageWidth / 2, yPos, { align: 'center' });
      yPos += 12;
    } else {
      yPos += 4;
    }

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(productName.substring(0, 50), pageWidth / 2, yPos, { align: 'center' });
    yPos += 12;

    // Barcode image.
    const barcodeWidth = 70; 
    const barcodeHeight = 25; 
    const xPos = (pageWidth - barcodeWidth) / 2;

    doc.addImage(dataUrl, 'PNG', xPos, yPos, barcodeWidth, barcodeHeight);
    
    doc.save(`Barcode_${sku}.pdf`);

  } catch (err) {
    console.error("Failed to generate PDF document", err);
    alert("Failed to generate PDF document for barcode.");
  }
};

export const downloadBarcodeWordDoc = async (
  sku: string, 
  productName: string, 
  businessName: string, 
  location: string, 
  contact: string,
  logoUrl?: string
) => {
  try {
    const dataUrl = await generateBarcodeDataUrl(sku);

    let logoHtml = "";
    if (logoUrl) {
      logoHtml = `<div style="text-align: center; margin-bottom: 10px; background-color: #ffffff !important; background: #ffffff !important;">
        <img src="${logoUrl}" style="max-height: 50px; width: auto;" alt="Logo" />
      </div>`;
    }

    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <meta name="color-scheme" content="light">
        <meta name="supported-color-schemes" content="light">
        <title>Barcode Label</title>
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          :root {
            color-scheme: light !important;
          }
          html, body { 
            background: #ffffff !important; 
            background-color: #ffffff !important; 
            color: #000000 !important; 
            margin: 0; 
            padding: 20px; 
          }
          table, tr, td, div, span, p {
            background: #ffffff !important;
            background-color: #ffffff !important;
            color: #000000 !important;
          }
          @media (prefers-color-scheme: dark) {
            html, body, table, tr, td, div, span, p {
                background: #ffffff !important;
                background-color: #ffffff !important;
                color: #000000 !important;
            }
          }
        </style>
      </head>
      <body bgcolor="#FFFFFF" text="#000000" style="background: #ffffff !important; background-color: #ffffff !important; color: #000000 !important;">
        <table width="100%" height="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="background: #ffffff !important; background-color: #FFFFFF !important; height: 100%; min-height: 100vh;">
          <tr>
            <td align="center" valign="top" bgcolor="#FFFFFF" style="background: #ffffff !important; background-color: #FFFFFF !important; padding-top: 50px;">
              <table width="350" cellpadding="20" cellspacing="0" border="1" bordercolor="#cccccc" bgcolor="#FFFFFF" style="background: #ffffff !important; background-color: #FFFFFF !important; border: 1px solid #ccc; margin: 0 auto; text-align: center;">
                 <tr>
                   <td align="center" bgcolor="#FFFFFF" style="background: #ffffff !important; background-color: #FFFFFF !important; color: #000000 !important; font-family: Arial, sans-serif;">
                      ${logoHtml}
                      <div style="font-weight: bold; font-size: 18px; color: #000000 !important; margin-bottom: 4px;">${businessName}</div>
                      <div style="font-size: 14px; color: #000000 !important; margin-bottom: 4px;">${location || 'Address not set'}</div>
                      ${contact ? `<div style="font-size: 14px; color: #000000 !important; margin-bottom: 12px;">Tel: ${contact}</div>` : ''}
                      <div style="font-weight: bold; font-size: 16px; color: #000000 !important; margin-bottom: 12px;">${productName}</div>
                      <div style="background: #ffffff !important; background-color: #ffffff !important; padding: 10px;">
                        <img src="${dataUrl}" alt="Barcode" style="max-width: 100%; height: auto; background: #ffffff !important; background-color: #FFFFFF !important;" />
                      </div>
                   </td>
                 </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlContent], {
      type: 'application/msword'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Barcode_${sku}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

  } catch (err) {
    console.error("Failed to generate Word document", err);
    alert("Failed to generate Word document for barcode.");
  }
};

