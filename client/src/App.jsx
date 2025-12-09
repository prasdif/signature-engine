
import React, { useState, useEffect } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { pdfjs, Document } from 'react-pdf';
import DraggableField from './components/DraggableField';
import PDFPageWrapper from './components/PDFPageWrapper';
import axios from 'axios';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Set worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const App = () => {
  const [pdfFile, setPdfFile] = useState(null);
  const [numPages, setNumPages] = useState(null);
  const [uploadedPdfId, setUploadedPdfId] = useState(null);
  const [items, setItems] = useState([]);
  const [scale, setScale] = useState(1.0); // Viewer scale
  const [signatureImage, setSignatureImage] = useState(null);
  const [signing, setSigning] = useState(false);
  const [signedUrl, setSignedUrl] = useState(null);

  // Responsive Scale Listener
  useEffect(() => {
    const handleResize = () => {
      const container = document.getElementById('pdf-container');
      if (container) {
        const width = container.offsetWidth;
        // standard A4 width approx 600px at scale 1?
        // Let's adjust scale to fit width
        const newScale = Math.min(width / 600, 1.0);
        setScale(Math.max(newScale, 0.5)); // Keep consistent scale logic or let CSS handle responsiveness via %?
        // Requirements: "Visual anchor"
        // If we render PDF with react-pdf, it uses Pixel dimensions relative to Scale.
        // My PDFPageWrapper uses % for positions. So if I change Scale, the PDF image grows/shrinks, 
        // and the Dropped Items using % top/left will grow/shrink/move proportionally! 
        // This satisfies the "Responsiveness Constraint".
        // However, we still want a readable scale.
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, [pdfFile]);

  const onFileChange = async (event) => {
    const file = event.target.files[0];
    if (file) {
      setPdfFile(file);
      // Upload to backend immediately to get ID/Hash prototype flow
      const formData = new FormData();
      formData.append('pdf', file);
      try {
        const res = await axios.post('http://localhost:5000/api/pdf/upload', formData);
        setUploadedPdfId(res.data.id); // In real app use this ID
      } catch (err) {
        console.error("Upload failed", err);
      }
    }
  };

  const onDrop = (pageIndex, coordsPercent, itemType) => {
    console.log("App: onDrop called", pageIndex, coordsPercent, itemType);
    setItems(prev => [
      ...prev,
      {
        id: Date.now(),
        pageIndex: pageIndex - 1, // react-pdf is 1-indexed for props, but 0-indexed for array/backend usually
        x: coordsPercent.x,
        y: coordsPercent.y,
        type: itemType.label,
        width: 150, // default px size for the box visual
        height: 60
      }
    ]);
    // Also prompt for signature image if it's a signature field?
    // For prototype, we will just allow "Sign" button at the end which uses a global signature or prompts then.
  };

  const removeItem = (id) => {
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const handleSign = async () => {
    if (items.length === 0) return alert("Drag a signature field onto the PDF first!");

    // Simulating signature input: ask user to upload a signature image or use a dummy one
    // For this demo, let's create a dummy signature (Base64) or ask input.
    // Let's use a file input for signature OR a canvas. Simpler: File Input in Sidebar.
    if (!signatureImage) return alert("Please upload a signature image first (in sidebar)");

    setSigning(true);
    try {
      // Processing only the FIRST signature field for this MVP
      const sigField = items.find(i => i.type === 'Signature');
      if (!sigField) return alert("Please add a Signature field.");

      // We need to convert % coordinates back to PDF Points.
      // How? We need PDF Page dimensions.
      // We can get them from onLoadSuccess of the page, but easier:
      // Let backend or here assume standards? 
      // Better: Get the dimensions from the rendered element? 
      // Warning: Rendered element is scaled.
      // We need the ORIGINAL PDF dimensions (Points).
      // react-pdf `onLoadSuccess` on Document gives numPages. 
      // `onLoadSuccess` on Page gives `originalWidth`, `originalHeight` etc? 
      // Let's assume standard A4 (595.28 x 841.89) if we can't get it easily, 
      // BUT accurate way is to pass % and let backend open PDF, get size, and multiply.

      // Backend update:
      // I will send { x: '50%', y: '20%' } strings or raw numbers as fraction?
      // User requirement: "Coordinate Object".
      // Let's send normalized coordinates (0-1) or percentages.
      // My backend logic currently expects Absolute Points or logic to convert.
      // I'll update backend logic to accept Percentages if I can't get points here easily without extra state?
      // Actually, I can get page width/height from the `pdf` object?
      // Let's just send Pixels relative to PDF Point Size (72DPI).
      // Wait, react-pdf Page `onLoadSuccess` event returns { width, height, originalWidth, originalHeight }.
      // I should capture that.

      // For now, I'll send the % and assume A4 in backend OR update backend to read the Page size and multiply. 
      // Sending % is robust for different page sizes.
      // Let's convert to formatted object:

      // Backend expects: x, y, width, height.
      // If I send percentage strings "50%", backend `parseFloat` will match.
      // I will update sending logic to be:



      // Wait, sending fixed 595/842 is risky if it's not A4. 
      // Ideally we send percentages and Backend gets real dimensions.
      // Let's change payload to send percentages and handle in backend? 
      // I'll stick to the "Backend expects Points" (approx) for this speed run, or I'll implement proper size fetching.
      // NOTE: the prompt implies "Bridges this gap flawlessly".
      // So calculating properly is important.
      // I will fetch PDF Metadata in backend to get Page Size, then apply the % I send from Frontend.
      // So in Frontend I send % (0-100).

      const realPayload = {
        coordinates: JSON.stringify({
          pageIndex: sigField.pageIndex,
          xPercent: sigField.x,
          yPercent: sigField.y,
          widthPercent: (sigField.width / document.querySelector('.react-pdf__Page').offsetWidth) * 100, // Box width relative to rendered page width
          heightPercent: (sigField.height / document.querySelector('.react-pdf__Page').offsetHeight) * 100
        }),
        signatureImage: signatureImage,
        pdfId: uploadedPdfId
      };

      // NOTE: Backend needs to be updated to handle this new Payload structure (Percent). I'll do that next.

      const res = await axios.post('http://localhost:5000/api/pdf/sign', realPayload);
      setSignedUrl(res.data.url);
    } catch (err) {
      console.error(err);
      alert("Signing failed");
    } finally {
      setSigning(false);
    }
  };

  const handleSignatureUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSignatureImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="flex h-screen bg-gray-50 overflow-hidden font-sans text-gray-900">
        {/* Sidebar */}
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col shadow-xl z-20">
          <div className="p-6 border-b border-gray-100">
            <h1 className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
              BoloForms
            </h1>
            <p className="text-xs text-gray-500 font-medium mt-1 uppercase tracking-wide">Signature Engine</p>
          </div>

          <div className="p-6 flex-1 overflow-y-auto">
            <div className="mb-8">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Document</h3>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-2xl cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all group">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <svg className="w-8 h-8 mb-3 text-gray-400 group-hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                  <p className="mb-2 text-sm text-gray-500"><span className="font-semibold">Click to upload PDF</span></p>
                </div>
                <input type="file" className="hidden" accept="application/pdf" onChange={onFileChange} />
              </label>
            </div>

            <div className="mb-8">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Fields</h3>
              <DraggableField type="Signature" label="Signature" icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>} />
              <DraggableField type="Text" label="Text Field" icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path></svg>} />
              <DraggableField type="Date" label="Date" icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>} />
            </div>

            <div className="mb-8">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">My Signature</h3>
              <label className="block text-sm font-medium text-gray-700 mb-2">Upload Image</label>
              <input type="file" accept="image/*" onChange={handleSignatureUpload} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
              {signatureImage && (
                <div className="mt-3 p-2 border rounded bg-white">
                  <img src={signatureImage} alt="Sig" className="h-12 object-contain mx-auto" />
                </div>
              )}
            </div>
          </div>

          <div className="p-6 border-t border-gray-200 bg-gray-50">
            <button
              onClick={handleSign}
              disabled={!pdfFile || items.length === 0 || signing}
              className={`w-full py-3 px-4 rounded-xl text-white font-bold shadow-lg transform transition-all 
                                ${!pdfFile || items.length === 0 ? 'bg-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-105 hover:shadow-xl'}
                            `}
            >
              {signing ? 'Processing...' : 'Sign Document'}
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto bg-gray-100/50 p-8 relative flex flex-col items-center">
          {!pdfFile ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mb-4">
                <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
              </div>
              <p className="text-lg font-medium">Upload a PDF to get started</p>
            </div>
          ) : (
            <div id="pdf-container" className="relative transition-all duration-300 ease-out" style={{ maxWidth: '100%', width: 'fit-content' }}>
              <Document file={pdfFile} onLoadSuccess={({ numPages }) => setNumPages(numPages)} className="shadow-2xl">
                {Array.from(new Array(numPages), (el, index) => (
                  <PDFPageWrapper
                    key={`page_${index + 1}`}
                    pageNumber={index + 1}
                    scale={scale} // Pass dynamic scale
                    onDrop={onDrop}
                    droppedItems={items.filter(i => i.pageIndex === index)}
                    removeDroppedItem={removeItem}
                  />
                ))}
              </Document>
            </div>
          )}
        </div>

        {/* Success Modal */}
        {signedUrl && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Document Signed!</h2>
              <p className="text-gray-500 mb-6">Your document has been successfully processed and signed securely.</p>

              <div className="flex gap-3">
                <a href={signedUrl} target="_blank" rel="noopener noreferrer" className="flex-1 py-3 px-4 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors">
                  Download PDF
                </a>
                <button onClick={() => setSignedUrl(null)} className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors">
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DndProvider>
  );
};

export default App;
