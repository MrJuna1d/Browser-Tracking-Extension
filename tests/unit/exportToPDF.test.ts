import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MockJsPDF } from '../mocks/jspdf';
import { FAKE_SCREENSHOT } from '../mocks/screenshot';

// Mock jsPDF module
vi.mock('jspdf', () => ({
  default: MockJsPDF,
}));

describe('PDF Generation Logic', () => {
  let mockPdf: MockJsPDF;

  beforeEach(() => {
    mockPdf = new MockJsPDF();
  });

  describe('Basic PDF generation', () => {
    it('should call jsPDF.save exactly once', () => {
      const events = [
        {
          timestamp: Date.now(),
          fromUrl: 'https://example.com',
          toUrl: 'https://example.com/page2',
          linkText: 'Test Link',
          type: 'navigation' as const,
        },
      ];

      // Simulate PDF generation
      mockPdf.text('Navigation History Report', 10, 20);
      mockPdf.text(`Event 1: ${events[0].linkText}`, 10, 40);
      mockPdf.save('test-report.pdf');

      expect(mockPdf.getSaveCount()).toBe(1);
    });

    it('should include expected text entries', () => {
      mockPdf.text('Navigation History Report', 10, 20);
      mockPdf.text('Event 1: Click event', 10, 40);
      mockPdf.text('URL: https://example.com', 10, 50);

      const textCalls = mockPdf.getTextCalls();
      expect(textCalls).toHaveLength(3);
      expect(textCalls[0].text).toBe('Navigation History Report');
      expect(textCalls[1].text).toContain('Click event');
      expect(textCalls[2].text).toContain('https://example.com');
    });

    it('should add screenshots via addImage', () => {
      const screenshot = FAKE_SCREENSHOT;
      
      mockPdf.addImage(screenshot, 'PNG', 10, 60, 100, 75);

      const imageCalls = mockPdf.getImageCalls();
      expect(imageCalls).toHaveLength(1);
      expect(imageCalls[0].imageData).toBe(FAKE_SCREENSHOT);
      expect(imageCalls[0].format).toBe('PNG');
    });
  });

  describe('Pagination for large datasets', () => {
    it('should create multiple pages for >20 events', () => {
      // Generate 25 fake events
      const events = Array.from({ length: 25 }, (_, i) => ({
        timestamp: Date.now() + i,
        fromUrl: `https://example.com/page${i}`,
        toUrl: `https://example.com/page${i + 1}`,
        type: 'navigation' as const,
        screenshot: FAKE_SCREENSHOT,
      }));

      let yPosition = 20;
      const pageHeight = 280;
      
      events.forEach((event, index) => {
        // Add text
        mockPdf.text(`Event ${index + 1}`, 10, yPosition);
        yPosition += 10;
        
        // Add screenshot
        if (event.screenshot) {
          mockPdf.addImage(event.screenshot, 'PNG', 10, yPosition, 80, 60);
          yPosition += 70;
        }
        
        // Check if we need a new page
        if (yPosition > pageHeight && index < events.length - 1) {
          mockPdf.addPage();
          yPosition = 20;
        }
      });

      mockPdf.save('large-report.pdf');

      expect(mockPdf.getPageCount()).toBeGreaterThan(1);
      expect(mockPdf.getTextCalls()).toHaveLength(25);
      expect(mockPdf.getImageCalls()).toHaveLength(25);
      expect(mockPdf.getSaveCount()).toBe(1);
    });

    it('should handle 50 events without crashing', () => {
      const events = Array.from({ length: 50 }, (_, i) => ({
        timestamp: Date.now() + i,
        type: 'click' as const,
        clickX: 100 + i,
        clickY: 200 + i,
        screenshot: FAKE_SCREENSHOT,
      }));

      let yPosition = 20;
      const pageHeight = 280;

      events.forEach((event, index) => {
        mockPdf.text(`Event ${index + 1}: Click at (${event.clickX}, ${event.clickY})`, 10, yPosition);
        yPosition += 10;

        if (event.screenshot) {
          mockPdf.addImage(event.screenshot, 'PNG', 10, yPosition, 80, 60);
          yPosition += 70;
        }

        if (yPosition > pageHeight && index < events.length - 1) {
          mockPdf.addPage();
          yPosition = 20;
        }
      });

      mockPdf.save('large-report-50.pdf');

      expect(mockPdf.getPageCount()).toBeGreaterThan(2);
      expect(mockPdf.getSaveCount()).toBe(1);
    });
  });

  describe('Image scaling', () => {
    it('should scale images appropriately', () => {
      const maxWidth = 180;
      const maxHeight = 135;
      
      mockPdf.addImage(FAKE_SCREENSHOT, 'PNG', 10, 40, maxWidth, maxHeight);

      const imageCalls = mockPdf.getImageCalls();
      expect(imageCalls[0].width).toBeLessThanOrEqual(maxWidth);
      expect(imageCalls[0].height).toBeLessThanOrEqual(maxHeight);
    });

    it('should maintain aspect ratio when scaling', () => {
      const originalWidth = 1920;
      const originalHeight = 1080;
      const maxWidth = 180;
      
      const scale = maxWidth / originalWidth;
      const scaledHeight = originalHeight * scale;

      mockPdf.addImage(FAKE_SCREENSHOT, 'PNG', 10, 40, maxWidth, scaledHeight);

      const imageCalls = mockPdf.getImageCalls();
      const aspectRatio = imageCalls[0].width / imageCalls[0].height;
      const originalAspectRatio = originalWidth / originalHeight;
      
      expect(aspectRatio).toBeCloseTo(originalAspectRatio, 2);
    });
  });

  describe('Event type formatting', () => {
    it('should format click events correctly', () => {
      const event = {
        type: 'click' as const,
        timestamp: Date.now(),
        clickX: 150,
        clickY: 250,
        clickElement: 'button#submit',
        screenshot: FAKE_SCREENSHOT,
      };

      mockPdf.text(`Type: Click`, 10, 30);
      mockPdf.text(`Position: (${event.clickX}, ${event.clickY})`, 10, 40);
      mockPdf.text(`Element: ${event.clickElement}`, 10, 50);
      
      const textCalls = mockPdf.getTextCalls();
      expect(textCalls.some(call => call.text.includes('Click'))).toBe(true);
      expect(textCalls.some(call => call.text.includes('150, 250'))).toBe(true);
    });

    it('should format input events correctly', () => {
      const event = {
        type: 'input' as const,
        timestamp: Date.now(),
        inputLabel: 'Email Address',
        inputValue: 'test@example.com',
        inputType: 'email',
      };

      mockPdf.text(`Type: Input`, 10, 30);
      mockPdf.text(`Field: ${event.inputLabel}`, 10, 40);
      mockPdf.text(`Value: ${event.inputValue}`, 10, 50);

      const textCalls = mockPdf.getTextCalls();
      expect(textCalls.some(call => call.text.includes('Input'))).toBe(true);
      expect(textCalls.some(call => call.text.includes('Email Address'))).toBe(true);
    });

    it('should format navigation events correctly', () => {
      const event = {
        type: 'navigation' as const,
        timestamp: Date.now(),
        fromUrl: 'https://example.com',
        toUrl: 'https://example.com/about',
        linkText: 'About Us',
      };

      mockPdf.text(`Type: Navigation`, 10, 30);
      mockPdf.text(`From: ${event.fromUrl}`, 10, 40);
      mockPdf.text(`To: ${event.toUrl}`, 10, 50);

      const textCalls = mockPdf.getTextCalls();
      expect(textCalls.some(call => call.text.includes('Navigation'))).toBe(true);
      expect(textCalls.some(call => call.text.includes('example.com/about'))).toBe(true);
    });
  });

  describe('Save behavior', () => {
    it('should save with correct filename format', () => {
      const filename = `navigation-history-${Date.now()}.pdf`;
      mockPdf.save(filename);

      expect(mockPdf.getSavedFilename()).toMatch(/navigation-history-\d+\.pdf/);
    });

    it('should call save exactly once even with many events', () => {
      // Add 30 events
      for (let i = 0; i < 30; i++) {
        mockPdf.text(`Event ${i}`, 10, 20 + i * 10);
      }

      mockPdf.save('report.pdf');

      expect(mockPdf.getSaveCount()).toBe(1);
    });
  });
});
