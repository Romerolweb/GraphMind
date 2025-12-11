import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { X, Mic, MicOff, Loader2 } from 'lucide-react';
import { GraphNode } from '../types';
import { GEMINI_LIVE_MODEL } from '../constants';
import { getLiveClient, base64EncodeAudio, decodeAudio, decodeAudioData } from '../services/geminiService';

interface LiveAudioModalProps {
  node: GraphNode;
  neighbors: GraphNode[];
  onClose: () => void;
}

const LiveAudioModal: React.FC<LiveAudioModalProps> = ({ node, neighbors, onClose }) => {
  const [status, setStatus] = useState<'connecting' | 'connected' | 'error' | 'closed'>('connecting');
  const [isMuted, setIsMuted] = useState(false);
  const [visualizerData, setVisualizerData] = useState<number[]>(new Array(10).fill(10));

  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sessionRef = useRef<any>(null);

  const connect = useCallback(async () => {
    try {
      setStatus('connecting');
      const ai = getLiveClient();

      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = inputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const neighborNames = neighbors.map(n => n.id).join(', ');
      
      const config = {
        model: GEMINI_LIVE_MODEL,
        config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: `You are an intelligent data assistant analyzing a graph visualization. 
            The user is asking about a node named "${node.id}".
            
            Context:
            - Node Data: ${JSON.stringify(node.data || {})}
            - Connected Neighbors: ${neighborNames || "None"}
            - The graph represents a dependency or knowledge structure.

            Your Goal:
            Explain the node's significance, its relationships to its neighbors, and answer any specific user questions. 
            Keep answers conversational, concise and insightful.`,
        }
      };
      
      const sessionPromise = ai.live.connect({
        ...config,
        callbacks: {
          onopen: () => {
            setStatus('connected');
            
            const source = inputCtx.createMediaStreamSource(stream);
            sourceRef.current = source;
            
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (e) => {
               if (isMuted) return; 
               const inputData = e.inputBuffer.getChannelData(0);
               const base64Data = base64EncodeAudio(inputData);
               
               sessionPromise.then(session => {
                  session.sendRealtimeInput({
                      media: {
                          mimeType: 'audio/pcm;rate=16000',
                          data: base64Data
                      }
                  });
               });

               const sum = inputData.reduce((a, b) => a + Math.abs(b), 0);
               const avg = sum / inputData.length;
               updateVisualizer(avg * 100);
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
             const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             if (audioData) {
                 const outputNode = outputCtx.createGain();
                 outputNode.connect(outputCtx.destination);
                 
                 if (nextStartTimeRef.current < outputCtx.currentTime) {
                     nextStartTimeRef.current = outputCtx.currentTime;
                 }

                 const audioBytes = decodeAudio(audioData);
                 const audioBuffer = await decodeAudioData(audioBytes, outputCtx, 24000, 1);
                 
                 const source = outputCtx.createBufferSource();
                 source.buffer = audioBuffer;
                 source.connect(outputNode);
                 source.start(nextStartTimeRef.current);
                 nextStartTimeRef.current += audioBuffer.duration;
                 
                 updateVisualizer(Math.random() * 50);
             }
          },
          onclose: () => setStatus('closed'),
          onerror: (err) => {
              console.error(err);
              setStatus('error');
          }
        }
      });
      sessionRef.current = sessionPromise;

    } catch (e) {
      console.error("Connection failed", e);
      setStatus('error');
    }
  }, [node, neighbors, isMuted]);

  const updateVisualizer = (loudness: number) => {
      setVisualizerData(prev => {
          const newData = [...prev.slice(1), Math.max(5, Math.min(100, loudness + Math.random() * 10))];
          return newData;
      });
  };

  useEffect(() => {
    connect();
    return () => {
       if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
       if (processorRef.current) processorRef.current.disconnect();
       if (sourceRef.current) sourceRef.current.disconnect();
       if (audioContextRef.current) audioContextRef.current.close();
    };
  }, [connect]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-800 border border-slate-600 rounded-xl p-6 w-96 shadow-2xl flex flex-col items-center">
        <div className="flex justify-between w-full mb-6">
            <h3 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
                <span className="text-blue-400"><Mic size={20} /></span>
                Voice Assistant
            </h3>
            <button onClick={onClose} className="text-slate-400 hover:text-white">
                <X size={20} />
            </button>
        </div>

        <div className="mb-8 w-full flex justify-center items-center gap-1 h-16">
            {visualizerData.map((h, i) => (
                <div 
                    key={i} 
                    className="w-2 bg-blue-500 rounded-full transition-all duration-75"
                    style={{ height: `${status === 'connected' ? h : 5}%`, opacity: status === 'connected' ? 1 : 0.3 }}
                />
            ))}
        </div>

        <div className="text-center mb-6">
            {status === 'connecting' && <span className="text-yellow-400 flex items-center gap-2 justify-center"><Loader2 className="animate-spin" /> Connecting...</span>}
            {status === 'connected' && <span className="text-green-400">Listening & Speaking</span>}
            {status === 'error' && <span className="text-red-400">Connection Error</span>}
        </div>

        <div className="flex gap-4">
             <button 
                onClick={() => setIsMuted(!isMuted)}
                className={`p-4 rounded-full ${isMuted ? 'bg-red-500/20 text-red-500' : 'bg-slate-700 text-slate-200'} hover:bg-slate-600 transition`}
             >
                 {isMuted ? <MicOff /> : <Mic />}
             </button>
             <button 
                onClick={onClose}
                className="px-6 py-3 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-medium transition"
             >
                 End Session
             </button>
        </div>
        
        <p className="mt-6 text-xs text-slate-500 text-center">
            Topic: <span className="font-mono text-slate-400">{node.id}</span>
        </p>
      </div>
    </div>
  );
};

export default LiveAudioModal;
