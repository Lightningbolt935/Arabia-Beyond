import React, { useState, useRef } from 'react';
import { Camera, UploadCloud, X } from 'lucide-react';

interface ImageUploaderProps {
  onAnalysisSuccess: (data: { destination: string; vibe: string; duration: number }) => void;
  onClose?: () => void;
}

export default function ImageUploader({ onAnalysisSuccess, onClose }: ImageUploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPEG, PNG, WEBP).');
      return;
    }

    setLoading(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64Data = e.target?.result as string;
      await analyzeWithVisionAI(base64Data, file.type);
    };
    reader.onerror = () => {
      setError('Failed to read file.');
      setLoading(false);
    };
    reader.readAsDataURL(file);
  };

  const analyzeWithVisionAI = async (base64Data: string, mimeType: string) => {
    try {
      const serverPort = 3000;
      const apiBase = window.location.hostname === 'localhost' ? `http://localhost:${serverPort}` : '';

      const response = await fetch(`${apiBase}/api/vision/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Data, mimeType })
      });

      if (!response.ok) {
        throw new Error('Image analysis failed');
      }

      const data = await response.json();
      if (!data.destination) {
        throw new Error('Could not identify a destination from the image.');
      }

      onAnalysisSuccess(data);
    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-in">
      <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-[#E6DEC8] text-[#0F241D] relative">
        <div className="bg-[#0B4232] border-b border-[#C4942E]/30 p-5 flex justify-between items-center text-white">
          <h3 className="font-display font-bold text-xl flex items-center gap-2.5 text-white">
            <Camera className="text-[#E8C56E] w-5 h-5" />
            Find Flights by Photo
          </h3>
          {onClose && (
            <button onClick={onClose} className="hover:bg-white/10 text-white/80 hover:text-white p-1.5 rounded-full transition-colors">
              <X size={20} />
            </button>
          )}
        </div>

        <div className="p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-4">
              <div className="w-16 h-16 bg-[#FAF7F0] border border-[#E6DEC8] rounded-full flex items-center justify-center relative">
                <div className="absolute inset-0 border-4 border-[#0B4232] border-t-[#C4942E] rounded-full animate-spin" />
                <Camera className="text-[#0B4232] animate-pulse" />
              </div>
              <div className="text-center">
                <p className="font-display font-bold text-[#0F241D] text-xl">Identifying Destination...</p>
                <p className="text-xs text-[#5B6E66] mt-1">Matching scenery to nearest airport route</p>
              </div>
            </div>
          ) : (
            <>
              <p className="text-center text-[#4F635B] text-sm mb-5 leading-relaxed">
                Upload a travel photo and we&apos;ll suggest matching flight destinations automatically.
              </p>

              <div
                className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center transition-all cursor-pointer ${
                  dragActive ? 'border-[#C4942E] bg-[#FAF2DE] scale-[0.98]' : 'border-[#D9CEB4] bg-[#FAF7F0] hover:border-[#0B4232] hover:bg-[#F4EFE4]'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleChange}
                  className="hidden"
                />

                <div className="w-14 h-14 bg-[#0B4232] rounded-full text-[#E8C56E] flex items-center justify-center mb-4 shadow-md">
                  <UploadCloud size={26} />
                </div>

                <p className="font-display font-bold text-[#0F241D] text-lg">Drop Photo Here</p>
                <p className="text-xs text-[#5B6E66] mt-1">or click to choose from your device</p>
              </div>

              {error && (
                <div className="mt-4 bg-rose-50 text-rose-700 p-3 rounded-xl border border-rose-200 text-sm flex items-center gap-2">
                  <span className="font-bold">Error:</span> {error}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
