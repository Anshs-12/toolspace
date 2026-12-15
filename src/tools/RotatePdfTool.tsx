import PdfWorkspace from '@/components/pdf/PdfWorkspace';

/**
 * Rotate PDF is the PDF workspace with turning active: the pages are on screen as
 * thumbnails and in the viewer, and a page is turned by picking it, not by typing
 * its number into a field.
 */
export default function RotatePdfTool() {
  return <PdfWorkspace operation="rotate" />;
}
