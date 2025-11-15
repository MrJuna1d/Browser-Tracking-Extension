import jsPDF from 'jspdf';

interface NavigationEntry {
  timestamp: number;
  fromUrl: string;
  toUrl: string;
  linkText?: string;
  linkHref?: string;
  screenshot?: string;
  type?: 'navigation' | 'input' | 'click' | 'tab';
  inputValue?: string;
  inputType?: string;
  inputLabel?: string;
  inputSelector?: string;
  clickX?: number;
  clickY?: number;
  clickElement?: string;
  clickSelector?: string;
  tabId?: number;
  tabOpenTime?: number;
  tabCloseTime?: number;
  tabDuration?: number;
  tabTitle?: string;
  tabUrl?: string;
}

interface FormatFunctions {
  formatTime: (timestamp: number) => string;
  formatDuration: (milliseconds: number) => string;
  formatUrl: (url: string) => string;
}

export function exportToPDF(
  navigationHistory: NavigationEntry[],
  formatFunctions: FormatFunctions
): void {
  const { formatTime, formatDuration, formatUrl } = formatFunctions;
  const pdf = new jsPDF();
  let yPosition = 20;
  const pageHeight = pdf.internal.pageSize.height;
  const pageWidth = pdf.internal.pageSize.width;
  const margin = 15;
  const contentWidth = pageWidth - (2 * margin);
  
  // Title
  pdf.setFontSize(18);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Browser Tracking Report', margin, yPosition);
  yPosition += 10;
  
  // Summary
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`Generated: ${new Date().toLocaleString()}`, margin, yPosition);
  yPosition += 6;
  pdf.text(`Total Entries: ${navigationHistory.length}`, margin, yPosition);
  yPosition += 10;
  
  // Draw line
  pdf.setLineWidth(0.5);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 10;
  
  // Process each entry
  for (let i = 0; i < navigationHistory.length; i++) {
    const entry = navigationHistory[i];
    
    // Check if we need a new page
    if (yPosition > pageHeight - 60) {
      pdf.addPage();
      yPosition = 20;
    }
    
    // Entry header
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    
    let entryTitle = '';
    let entryColor: [number, number, number] = [0, 0, 0];
    
    if (entry.type === 'click') {
      entryTitle = `🖱️ CLICK - ${entry.clickElement}`;
      entryColor = [255, 152, 0];
    } else if (entry.type === 'input') {
      entryTitle = `📝 INPUT - ${entry.inputLabel}`;
      entryColor = [76, 175, 80];
    } else if (entry.type === 'tab') {
      entryTitle = `📑 TAB - ${entry.tabTitle}`;
      entryColor = [156, 39, 176];
    } else {
      entryTitle = `🔗 NAVIGATION - ${entry.linkText}`;
      entryColor = [33, 150, 243];
    }
    
    pdf.setTextColor(...entryColor);
    pdf.text(`Entry #${i + 1}: ${entryTitle}`, margin, yPosition);
    pdf.setTextColor(0, 0, 0);
    yPosition += 7;
    
    // Timestamp
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Time: ${formatTime(entry.timestamp)}`, margin, yPosition);
    yPosition += 5;
    
    // Type-specific information
    if (entry.type === 'click') {
      pdf.text(`Position: X=${entry.clickX}px, Y=${entry.clickY}px`, margin, yPosition);
      yPosition += 5;
      pdf.text(`Selector: ${entry.clickSelector}`, margin, yPosition);
      yPosition += 5;
      pdf.text(`Page: ${formatUrl(entry.fromUrl)}`, margin, yPosition);
      yPosition += 5;
    } else if (entry.type === 'input') {
      pdf.text(`Type: ${entry.inputType}`, margin, yPosition);
      yPosition += 5;
      pdf.text(`Value: ${entry.inputValue?.substring(0, 100)}${(entry.inputValue?.length || 0) > 100 ? '...' : ''}`, margin, yPosition);
      yPosition += 5;
      pdf.text(`Selector: ${entry.inputSelector}`, margin, yPosition);
      yPosition += 5;
      pdf.text(`Page: ${formatUrl(entry.fromUrl)}`, margin, yPosition);
      yPosition += 5;
    } else if (entry.type === 'tab') {
      pdf.text(`URL: ${formatUrl(entry.tabUrl || entry.fromUrl)}`, margin, yPosition);
      yPosition += 5;
      if (entry.tabOpenTime) {
        pdf.text(`Opened: ${formatTime(entry.tabOpenTime)}`, margin, yPosition);
        yPosition += 5;
      }
      if (entry.tabCloseTime) {
        pdf.text(`Closed: ${formatTime(entry.tabCloseTime)}`, margin, yPosition);
        yPosition += 5;
      }
      if (entry.tabDuration) {
        pdf.text(`Duration: ${formatDuration(entry.tabDuration)}`, margin, yPosition);
        yPosition += 5;
      }
      pdf.text(`Tab ID: ${entry.tabId}`, margin, yPosition);
      yPosition += 5;
    } else {
      pdf.text(`From: ${formatUrl(entry.fromUrl)}`, margin, yPosition);
      yPosition += 5;
      pdf.text(`To: ${formatUrl(entry.toUrl)}`, margin, yPosition);
      yPosition += 5;
    }
    
    // Add screenshot if available
    if (entry.screenshot) {
      // Check if we need a new page for the screenshot
      if (yPosition > pageHeight - 100) {
        pdf.addPage();
        yPosition = 20;
      }
      
      try {
        const imgWidth = contentWidth;
        const imgHeight = (imgWidth * 9) / 16; // Assuming 16:9 aspect ratio
        
        pdf.text('Screenshot:', margin, yPosition);
        yPosition += 5;
        
        pdf.addImage(entry.screenshot, 'PNG', margin, yPosition, imgWidth, imgHeight);
        yPosition += imgHeight + 5;
      } catch (error) {
        console.error('Failed to add screenshot to PDF:', error);
        pdf.text('Screenshot: [Failed to embed]', margin, yPosition);
        yPosition += 5;
      }
    }
    
    // Draw separator line
    yPosition += 5;
    pdf.setDrawColor(200, 200, 200);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;
  }
  
  // Save PDF
  pdf.save(`browser-tracking-report-${Date.now()}.pdf`);
}
