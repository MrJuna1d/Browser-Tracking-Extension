import { vi } from 'vitest';

/**
 * Mock jsPDF class for testing PDF generation
 */
export class MockJsPDF {
  private textCalls: Array<{ text: string; x: number; y: number }> = [];
  private imageCalls: Array<{ imageData: string; format: string; x: number; y: number; width: number; height: number }> = [];
  private pageCalls: number = 0;
  private saveCalls: number = 0;
  private savedFilename: string = '';
  
  public internal = {
    pageSize: {
      width: 210,
      height: 297,
    },
  };

  constructor(options?: any) {
    // Mock constructor
  }

  text(text: string | string[], x: number, y: number) {
    const textStr = Array.isArray(text) ? text.join(' ') : text;
    this.textCalls.push({ text: textStr, x, y });
    return this;
  }

  addImage(imageData: string, format: string, x: number, y: number, width: number, height: number) {
    this.imageCalls.push({ imageData, format, x, y, width, height });
    return this;
  }

  addPage() {
    this.pageCalls++;
    return this;
  }

  save(filename: string) {
    this.saveCalls++;
    this.savedFilename = filename;
    return this;
  }

  setFontSize(size: number) {
    return this;
  }

  setFont(font: string, style?: string) {
    return this;
  }

  setTextColor(r: number, g?: number, b?: number) {
    return this;
  }

  setLineWidth(width: number) {
    return this;
  }

  line(x1: number, y1: number, x2: number, y2: number) {
    return this;
  }

  rect(x: number, y: number, width: number, height: number) {
    return this;
  }

  // Test helpers
  getTextCalls() {
    return this.textCalls;
  }

  getImageCalls() {
    return this.imageCalls;
  }

  getPageCount() {
    return this.pageCalls + 1; // +1 for initial page
  }

  getSaveCount() {
    return this.saveCalls;
  }

  getSavedFilename() {
    return this.savedFilename;
  }

  reset() {
    this.textCalls = [];
    this.imageCalls = [];
    this.pageCalls = 0;
    this.saveCalls = 0;
    this.savedFilename = '';
  }
}

// Export as default for jsPDF mock
export default MockJsPDF;
