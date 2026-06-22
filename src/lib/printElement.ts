export const printElement = (element: HTMLElement | null, title = 'Print') => {
  if (!element) return;

  let iframe = document.getElementById('print-iframe') as HTMLIFrameElement;
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = 'print-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);
  }

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc) return;

  iframeDoc.open();
  iframeDoc.write('<html><head><title>' + title + '</title>');
  
  // Clone all styles
  const styles = document.querySelectorAll('style, link[rel="stylesheet"]');
  styles.forEach(style => {
    iframeDoc.write(style.outerHTML);
  });
  
  // Base print styles
  iframeDoc.write(`
    <style>
      @page { margin: 10mm; }
      body { margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; background: transparent !important; }
      * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    </style>
  `);

  iframeDoc.write('</head><body class="bg-white">');
  // Pass over structural computed styles if any, but since we rely on Tailwind, classnames should suffice.
  // Wait, if origin element has text color, let's wrap it in a div that copies it.
  const computed = window.getComputedStyle(element);
  iframeDoc.write(`<div style="color: ${computed.color}; font-family: ${computed.fontFamily}; font-size: ${computed.fontSize};">`);
  iframeDoc.write(element.innerHTML);
  iframeDoc.write('</div>');
  iframeDoc.write('</body></html>');
  iframeDoc.close();

  const triggerPrint = () => {
    if (iframe.contentWindow) {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }
  };

  // Wait a bit for styles to parse in the iframe
  setTimeout(triggerPrint, 500);
};
