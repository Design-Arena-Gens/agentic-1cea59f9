declare module 'pdf-parse' {
  interface PDFInfo {
    version?: string;
  }
  interface PDFMetadata { info?: PDFInfo }
  interface PDFData {
    numpages: number;
    numrender: number;
    info: PDFInfo;
    metadata?: PDFMetadata;
    text: string;
    version?: string;
  }
  function pdf(data: Buffer | Uint8Array): Promise<PDFData>;
  export default pdf;
}
