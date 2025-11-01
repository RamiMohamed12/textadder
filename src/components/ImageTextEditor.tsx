'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';

interface TextOptions {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  outlineWidth: number;
  outlineColor: string;
  fontFamily: string;
  blur: number;
  opacity: number;
}

export default function ImageTextEditor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fontInputRef = useRef<HTMLInputElement>(null);

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [fontFile, setFontFile] = useState<ArrayBuffer | null>(null);
  const [fontName, setFontName] = useState<string>('Arial');
  const [textOptions, setTextOptions] = useState<TextOptions>({
    text: 'Your text here',
    x: 50,
    y: 50,
    fontSize: 48,
    color: '#FFFFFF',
    outlineWidth: 0,
    outlineColor: '#000000',
    fontFamily: 'Arial',
    blur: 0,
    opacity: 100,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // Handle image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          setImage(img);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle font upload
  const handleFontUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setFontFile(event.target?.result as ArrayBuffer);
        setFontName(file.name.replace('.ttf', '').replace('.TTF', ''));
        setTextOptions((prev) => ({
          ...prev,
          fontFamily: file.name.replace('.ttf', '').replace('.TTF', ''),
        }));
      };
      reader.readAsArrayBuffer(file);
    }
  };

  // Draw canvas
  useEffect(() => {
    if (!image || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = image.width;
    canvas.height = image.height;

    // Draw image
    ctx.drawImage(image, 0, 0);

    // Save context state
    ctx.save();

    // Apply blur filter if needed
    if (textOptions.blur > 0) {
      ctx.filter = `blur(${textOptions.blur}px)`;
    }

    // Apply opacity
    ctx.globalAlpha = textOptions.opacity / 100;

    // Set font
    let fontStyle = `${textOptions.fontSize}px`;
    if (fontFile && fontName) {
      fontStyle = `${textOptions.fontSize}px "${fontName}"`;
    } else {
      fontStyle = `${textOptions.fontSize}px ${textOptions.fontFamily}`;
    }
    ctx.font = fontStyle;

    // Draw outline text if outline width > 0
    if (textOptions.outlineWidth > 0) {
      ctx.strokeStyle = textOptions.outlineColor;
      ctx.lineWidth = textOptions.outlineWidth;
      ctx.strokeText(textOptions.text, textOptions.x, textOptions.y);
    }

    // Draw filled text
    ctx.fillStyle = textOptions.color;
    ctx.fillText(textOptions.text, textOptions.x, textOptions.y);

    // Restore context state
    ctx.restore();
  }, [image, textOptions, fontFile, fontName]);

  // Mouse events for text position - optimized
  const handleCanvasMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;

    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    // Check if click is near text
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    ctx.font = `${textOptions.fontSize}px ${textOptions.fontFamily}`;
    const textWidth = ctx.measureText(textOptions.text).width;
    const textHeight = textOptions.fontSize;

    if (
      mouseX >= textOptions.x - 10 &&
      mouseX <= textOptions.x + textWidth + 10 &&
      mouseY >= textOptions.y - textHeight &&
      mouseY <= textOptions.y + 10
    ) {
      setIsDragging(true);
      setDragOffset({
        x: mouseX - textOptions.x,
        y: mouseY - textOptions.y,
      });
    }
  }, [textOptions]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;

    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    setTextOptions((prev) => ({
      ...prev,
      x: Math.max(0, mouseX - dragOffset.x),
      y: Math.max(textOptions.fontSize, mouseY - dragOffset.y),
    }));
  }, [isDragging, dragOffset, textOptions.fontSize]);

  const handleCanvasMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Export image
  const exportImage = async (format: 'jpg' | 'png') => {
    if (!canvasRef.current) return;

    const link = document.createElement('a');
    
    if (format === 'png') {
      link.href = canvasRef.current.toDataURL('image/png', 1.0);
      link.download = 'image.png';
    } else {
      link.href = canvasRef.current.toDataURL('image/jpeg', 1.0);
      link.download = 'image.jpg';
    }

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">Image Text Editor</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Canvas */}
          <div className="lg:col-span-2">
            <div className="bg-black p-4 rounded-lg border border-neutral-800">
              {image ? (
                <canvas
                  ref={canvasRef}
                  onMouseDown={handleCanvasMouseDown}
                  onMouseMove={handleCanvasMouseMove}
                  onMouseUp={handleCanvasMouseUp}
                  onMouseLeave={handleCanvasMouseUp}
                  className="w-full border border-neutral-700 rounded cursor-grab active:cursor-grabbing"
                  style={{ maxHeight: '600px', objectFit: 'contain' }}
                />
              ) : (
                <div className="w-full h-96 bg-neutral-900 rounded flex items-center justify-center text-neutral-500">
                  Upload an image to start
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-6">
            {/* Image Upload */}
            <div>
              <label className="block text-sm font-semibold mb-2">Upload Image</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white border-0"
              >
                Upload Image
              </Button>
            </div>

            {/* Font Upload */}
            <div>
              <label className="block text-sm font-semibold mb-2">Upload Font (.TTF)</label>
              <input
                ref={fontInputRef}
                type="file"
                accept=".ttf,.TTF"
                onChange={handleFontUpload}
                className="hidden"
              />
              <Button
                onClick={() => fontInputRef.current?.click()}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white border-0"
                disabled={!image}
              >
                Upload Font
              </Button>
              {fontName && fontName !== 'Arial' && (
                <p className="text-xs text-neutral-400 mt-1">{fontName}</p>
              )}
            </div>

            {image && (
              <>
                {/* Text Input */}
                <div>
                  <label className="block text-sm font-semibold mb-2">Text</label>
                  <Input
                    type="text"
                    value={textOptions.text}
                    onChange={(e) =>
                      setTextOptions((prev) => ({ ...prev, text: e.target.value }))
                    }
                    placeholder="Enter text"
                    className="bg-neutral-900 border-neutral-700 text-white"
                  />
                </div>

                {/* Font Size */}
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Font Size: {textOptions.fontSize}px
                  </label>
                  <Slider
                    value={[textOptions.fontSize]}
                    onValueChange={(value) =>
                      setTextOptions((prev) => ({ ...prev, fontSize: value[0] }))
                    }
                    min={12}
                    max={200}
                    step={1}
                    className="w-full"
                  />
                </div>

                {/* Text Color */}
                <div>
                  <label className="block text-sm font-semibold mb-2">Text Color</label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="color"
                      value={textOptions.color}
                      onChange={(e) =>
                        setTextOptions((prev) => ({ ...prev, color: e.target.value }))
                      }
                      className="w-12 h-10 rounded cursor-pointer border-neutral-700"
                    />
                    <span className="text-sm text-neutral-400">{textOptions.color}</span>
                  </div>
                </div>

                {/* Opacity */}
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Opacity: {textOptions.opacity}%
                  </label>
                  <Slider
                    value={[textOptions.opacity]}
                    onValueChange={(value) =>
                      setTextOptions((prev) => ({ ...prev, opacity: value[0] }))
                    }
                    min={0}
                    max={100}
                    step={1}
                    className="w-full"
                  />
                </div>

                {/* Blur */}
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Blur: {textOptions.blur}px
                  </label>
                  <Slider
                    value={[textOptions.blur]}
                    onValueChange={(value) =>
                      setTextOptions((prev) => ({ ...prev, blur: value[0] }))
                    }
                    min={0}
                    max={20}
                    step={0.5}
                    className="w-full"
                  />
                </div>

                {/* Outline Width */}
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Outline Width: {textOptions.outlineWidth}px
                  </label>
                  <Slider
                    value={[textOptions.outlineWidth]}
                    onValueChange={(value) =>
                      setTextOptions((prev) => ({ ...prev, outlineWidth: value[0] }))
                    }
                    min={0}
                    max={20}
                    step={1}
                    className="w-full"
                  />
                </div>

                {/* Outline Color */}
                <div>
                  <label className="block text-sm font-semibold mb-2">Outline Color</label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="color"
                      value={textOptions.outlineColor}
                      onChange={(e) =>
                        setTextOptions((prev) => ({ ...prev, outlineColor: e.target.value }))
                      }
                      className="w-12 h-10 rounded cursor-pointer border-neutral-700"
                    />
                    <span className="text-sm text-neutral-400">{textOptions.outlineColor}</span>
                  </div>
                </div>

                {/* Position Info */}
                <div className="bg-neutral-900 p-3 rounded text-xs border border-neutral-800">
                  <p className="text-neutral-400">Position: ({textOptions.x.toFixed(0)}, {textOptions.y.toFixed(0)})</p>
                  <p className="text-neutral-500 text-xs">Drag text on canvas to reposition</p>
                </div>

                {/* Export Buttons */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold">Export</label>
                  <Button
                    onClick={() => exportImage('png')}
                    className="w-full bg-green-600 hover:bg-green-500 text-white border-0"
                  >
                    Save as PNG
                  </Button>
                  <Button
                    onClick={() => exportImage('jpg')}
                    className="w-full bg-green-600 hover:bg-green-500 text-white border-0"
                  >
                    Save as JPG
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
