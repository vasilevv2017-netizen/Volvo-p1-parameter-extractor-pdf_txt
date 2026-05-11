import { useState, useRef, ChangeEvent } from "react";
import { Upload, FileText, Download, Loader2, AlertCircle, RefreshCcw, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { extractP1Parameters } from "./services/geminiService";

type AppState = "upload" | "processing" | "result" | "error";

export default function App() {
  const [state, setState] = useState<AppState>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [parameters, setParameters] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("volvo_parameters.txt");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== "application/pdf") {
        setError("Пожалуйста, выберите файл формата PDF.");
        setState("error");
        return;
      }
      setFile(selectedFile);
      setFileName(selectedFile.name.replace(".pdf", "_params.txt"));
      processFile(selectedFile);
    }
  };

  const processFile = async (selectedFile: File) => {
    setState("processing");
    setError(null);
    try {
      const extracted = await extractP1Parameters(selectedFile);
      if (extracted.length === 0) {
        setError("Параметры P1 не найдены в этом файле.");
        setState("error");
      } else {
        setParameters(extracted);
        setState("result");
      }
    } catch (err: any) {
      setError(err.message || "Произошла ошибка при обработке файла.");
      setState("error");
    }
  };

  const handleDownload = () => {
    const content = parameters.join(", ");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen p-6 md:p-12 max-w-6xl mx-auto flex flex-col gap-12 text-[#1A1A1A]">
      <header className="flex justify-between items-baseline border-b border-[#1A1A1A] pb-4">
        <div className="flex flex-col">
          <h1 className="text-4xl editorial-heading font-black">Volvo P1 Extractor</h1>
          <p className="label-caps opacity-60 font-semibold italic mt-1">Technical Utility / Version 4 Architecture</p>
        </div>
        <div className="hidden md:block text-right">
          <span className="label-caps font-bold">System 04.0 / Core Processor</span>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-12">
        {/* Left Column: Flow 01 & 02 */}
        <div className="md:col-span-4 flex flex-col gap-12">
          <section>
            <h2 className="label-caps border-b border-[#1A1A1A]/10 pb-2 mb-6">01. Upload Source</h2>
            <AnimatePresence mode="wait">
              {state === "upload" || state === "error" ? (
                <motion.div
                  key="upload-zone"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="border-2 border-dashed border-[#1A1A1A]/20 h-64 flex flex-col items-center justify-center bg-white group hover:border-[#1A1A1A] transition-colors cursor-pointer relative overflow-hidden"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const droppedFile = e.dataTransfer.files[0];
                    if (droppedFile && droppedFile.type === "application/pdf") {
                      setFile(droppedFile);
                      setFileName(droppedFile.name.replace(".pdf", "_params.txt"));
                      processFile(droppedFile);
                    }
                  }}
                >
                  <div className="w-12 h-12 border border-[#1A1A1A] mb-4 flex items-center justify-center group-hover:bg-[#1A1A1A] group-hover:text-white transition-colors">
                    <span className="text-2xl">+</span>
                  </div>
                  <p className="text-xs font-bold uppercase tracking-tighter">Select PDF Document</p>
                  <p className="text-[10px] opacity-40 mt-1 uppercase tracking-widest font-mono">
                    {file ? file.name : "Waiting for file..."}
                  </p>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".pdf"
                    className="hidden"
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="upload-active"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="border border-[#1A1A1A]/10 p-6 bg-white flex flex-col gap-4"
                >
                  <div className="flex justify-between items-center">
                    <span className="label-caps opacity-40">Active File</span>
                    <button 
                      onClick={() => setState("upload")}
                      className="text-[10px] uppercase font-bold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="font-mono text-xs flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    {file?.name}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          <section className="mt-auto">
            <h2 className="label-caps border-b border-[#1A1A1A]/10 pb-2 mb-4">02. Logic Params</h2>
            <ul className="text-[12px] space-y-4 font-serif">
              <li className="flex justify-between italic border-b border-[#1A1A1A]/5 pb-1">
                <span>Column Index</span> <span>ID [03]</span>
              </li>
              <li className="flex justify-between italic text-[#1A1A1A]/50 border-b border-[#1A1A1A]/5 pb-1">
                <span>Primary Match</span> <span>P1*, VINNO, etc.</span>
              </li>
              <li className="flex justify-between italic text-[#1A1A1A]/50 border-b border-[#1A1A1A]/5 pb-1">
                <span>Max Length</span> <span>5 Char Limit</span>
              </li>
            </ul>
          </section>
        </div>

        {/* Center Column: 03 Extraction Stream */}
        <div className="md:col-span-5 md:border-l md:border-r border-[#1A1A1A]/10 md:px-8">
          <h2 className="label-caps border-b border-[#1A1A1A]/10 pb-2 mb-6">03. Extraction Stream</h2>
          
          <div className="min-h-[400px] flex flex-col gap-4">
            <AnimatePresence mode="wait">
              {state === "processing" ? (
                <motion.div
                  key="processing-stream"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center justify-center h-full gap-4 text-center py-12"
                >
                  <Loader2 className="w-8 h-8 animate-spin text-[#1A1A1A]" />
                  <p className="font-serif italic text-sm">Scanning ID columns for identifiers...</p>
                </motion.div>
              ) : state === "result" ? (
                <motion.div
                  key="result-stream"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="font-mono text-[11px] leading-relaxed flex flex-col h-full"
                >
                  <div className="flex justify-between border-b border-[#1A1A1A]/20 py-2 text-[#1A1A1A]/40 font-bold uppercase tracking-widest text-[9px]">
                    <span>IDX</span><span>IDENTIFIER</span><span>STATUS</span>
                  </div>
                  <div className="overflow-y-auto max-h-[400px] pr-2 custom-scrollbar">
                    {parameters.map((param, i) => (
                      <div key={i} className="py-2 flex justify-between border-b border-[#1A1A1A]/5 group hover:bg-[#1A1A1A] hover:text-white px-1 transition-colors">
                        <span className="opacity-40">{(i + 1).toString().padStart(4, "0")}</span>
                        <span className="font-bold tracking-widest">{param}</span>
                        <span className="text-green-700 group-hover:text-green-400 font-bold">EXTRACTED</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 p-4 bg-yellow-50/50 border border-[#1A1A1A]/5">
                    <p className="italic font-serif text-[13px] leading-relaxed">
                      Scan complete. All strings starting with \"P1\" have been sequentiality indexed from the specified column context.
                    </p>
                  </div>
                </motion.div>
              ) : state === "error" ? (
                <motion.div
                  key="error-stream"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-12 gap-4 text-center"
                >
                  <AlertCircle className="w-12 h-12 text-red-600" />
                  <div className="space-y-1">
                    <p className="font-bold text-red-600 uppercase text-xs tracking-widest">Protocol Failure</p>
                    <p className="font-serif italic text-sm text-[#1A1A1A]/60">{error}</p>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty-stream"
                  className="flex flex-col items-center justify-center py-12 opacity-20 filter grayscale"
                >
                  <FileText className="w-16 h-16 mb-4" />
                  <p className="label-caps">Awaiting document feed</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Column: 04 Finalize */}
        <div className="md:col-span-3 flex flex-col">
          <h2 className="label-caps border-b border-[#1A1A1A]/10 pb-2 mb-6">04. Finalize & Save</h2>

            <div className="flex-1 flex flex-col gap-8">
            <div>
              <label className="label-caps opacity-40 mb-2 block">Output Filename</label>
              <input
                type="text"
                value={fileName}
                disabled={state !== "result"}
                onChange={(e) => setFileName(e.target.value)}
                className="input-editorial w-full py-2 text-lg disabled:opacity-30 transition-opacity"
              />
            </div>

            <div className="flex-1">
              <label className="label-caps opacity-40 mb-2 block">CSV Preview</label>
              <div className="font-mono text-[10px] break-all border border-[#1A1A1A]/10 p-4 bg-white min-h-[120px] max-h-[160px] overflow-y-auto text-[#1A1A1A]/60 leading-relaxed">
                {parameters.length > 0 ? parameters.join(", ") : "No data processed."}
              </div>
            </div>

            <div className="flex flex-col gap-3 mt-auto">
              <button
                id="download-btn"
                disabled={state !== "result"}
                onClick={handleDownload}
                className="btn-editorial p-6 flex justify-between items-center disabled:opacity-20 disabled:grayscale transition-all"
              >
                <span>Download Dataset</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              
              {state === "result" && (
                <button
                  onClick={() => {
                    setState("upload");
                    setFile(null);
                    setParameters([]);
                  }}
                  className="text-[10px] uppercase font-bold tracking-widest text-[#1A1A1A]/40 hover:text-[#1A1A1A] transition-colors flex items-center justify-center gap-2 py-2"
                >
                  <RefreshCcw className="w-3 h-3" />
                  Process Next File
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-auto flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] uppercase tracking-widest border-t border-[#1A1A1A] pt-4 pb-8">
        <div className="font-bold italic">Volvo P1 Technical Extraction Utility</div>
        <div className="opacity-40 italic">Mobile Storage Protocol v4.0.0 Ready</div>
      </footer>
    </div>
  );
}
