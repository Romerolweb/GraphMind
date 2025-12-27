import { GoogleGenAI, Type } from "@google/genai";
import { GEMINI_SEARCH_MODEL, GEMINI_LIVE_MODEL } from '../constants';
import { SearchResult, GraphData } from '../types';

export const searchForNodeExplanation = async (nodeId: string, context?: any): Promise<SearchResult> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key not found");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    I am viewing a graph visualization. 
    Explain the concept or entity "${nodeId}" in the context of this data: ${JSON.stringify(context || {})}.
    Provide a concise summary suitable for a tooltip or side panel.
    Use Google Search to find the most accurate and up-to-date information.
  `;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_SEARCH_MODEL,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "No information found.";
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
      uri: chunk.web?.uri || '',
      title: chunk.web?.title || 'Source',
    })).filter((s: any) => s.uri) || [];

    return { text, sources };
  } catch (error) {
    console.error("Gemini Search Error:", error);
    return { text: "Error fetching explanation. Please try again.", sources: [] };
  }
};

export const generateKnowledgeGraph = async (inputText: string, mode: 'full' | 'entities' = 'full'): Promise<GraphData> => {
    if (!process.env.API_KEY) throw new Error("API Key not found");
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    let prompt = '';
    let responseSchema: any = {};

    if (mode === 'entities') {
        prompt = `
          You are an objective Entity Extractor.
          Analyze the following text and extract distinct concepts/entities (Nodes).
          Do NOT extract relationships.
          
          Text: "${inputText}"
          
          Rules:
          1. Create a Node for every distinct concept/entity.
          2. Do not hallucinate. Only use information provided in the text.
          
          Output JSON format:
          {
            "nodes": [{ "id": "ConceptName", "group": "concept" }]
          }
        `;
        responseSchema = {
            type: Type.OBJECT,
            properties: {
                nodes: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            id: { type: Type.STRING },
                            group: { type: Type.STRING }
                        },
                        required: ["id", "group"]
                    }
                }
            }
        };
    } else {
        prompt = `
          You are an objective Knowledge Graph extractor.
          Analyze the following text and extract entities (Nodes) and relationships (Links).
          
          Text: "${inputText}"
          
          Rules:
          1. Create a Node for every distinct concept, person, object, or place.
          2. Create a Link for every relationship, action, or state-of-being defined in the text.
          3. CRITICAL: The 'source' and 'target' fields in the links MUST EXACTLY MATCH the 'id' fields of the generated nodes.
          4. The 'label' of the link should be the predicate (e.g., 'eats', 'lives in', 'is', 'was', 'became').
          5. Do not leave nodes disconnected if a relationship exists in the text.
          
          Output JSON format:
          {
            "nodes": [{ "id": "ConceptName", "group": "concept" }],
            "links": [{ "source": "ConceptName", "target": "OtherConcept", "label": "predicate" }]
          }
        `;
        responseSchema = {
            type: Type.OBJECT,
            properties: {
                nodes: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            id: { type: Type.STRING },
                            group: { type: Type.STRING }
                        },
                        required: ["id", "group"]
                    }
                },
                links: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            source: { type: Type.STRING },
                            target: { type: Type.STRING },
                            label: { type: Type.STRING }
                        },
                        required: ["source", "target", "label"]
                    }
                }
            }
        };
    }

    try {
        const response = await ai.models.generateContent({
            model: GEMINI_SEARCH_MODEL,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema
            }
        });

        const raw = JSON.parse(response.text || "{}");
        
        // Post-process to add Provenance Metadata
        const nodes = (raw.nodes || []).map((n: any) => ({
            ...n,
            val: 10,
            metadata: { creator: 'ai' }
        }));
        
        // Post-process links to ensure type and metadata
        const links = (raw.links || []).map((l: any) => ({
            ...l,
            type: 'dependency', // Standard directional link
            metadata: { creator: 'ai' }
        }));

        return { nodes, links };
    } catch (e) {
        console.error("Extraction Failed", e);
        throw new Error("Failed to generate graph from text.");
    }
};

// --- Live Audio Utilities ---

export const getLiveClient = () => {
    if (!process.env.API_KEY) throw new Error("API Key missing");
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    return ai;
};


// Audio encoding helpers strictly from documentation
export function floatTo16BitPCM(float32Array: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(float32Array.length * 2);
  const view = new DataView(buffer);
  let offset = 0;
  for (let i = 0; i < float32Array.length; i++, offset += 2) {
    let s = Math.max(-1, Math.min(1, float32Array[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
  return buffer;
}

export function base64EncodeAudio(float32Array: Float32Array): string {
  const arrayBuffer = floatTo16BitPCM(float32Array);
  let binary = '';
  const bytes = new Uint8Array(arrayBuffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeAudio(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}