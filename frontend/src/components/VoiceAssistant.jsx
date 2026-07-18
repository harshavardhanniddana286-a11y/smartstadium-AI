import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Mic, MicOff, Send, Volume2, VolumeX, Languages, Sparkles } from 'lucide-react';

const LANGUAGES_LIST = [
  'English', 'Arabic', 'Spanish', 'French', 'German', 'Portuguese', 'Hindi', 'Bengali',
  'Russian', 'Japanese', 'Chinese', 'Korean', 'Italian', 'Dutch', 'Turkish', 'Swedish',
  'Polish', 'Norwegian', 'Danish', 'Finnish', 'Greek', 'Czech', 'Romanian', 'Vietnamese',
  'Thai', 'Indonesian', 'Malay', 'Ukrainian', 'Hebrew', 'Persian', 'Slovak', 'Croatian'
];

const VoiceAssistant = () => {
  const { chatHistory, sendChatMessage, language, setLanguage, accessibilityMode } = useApp();
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(!accessibilityMode.audioGuidance);
  const [chatLoading, setChatLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const chatEndRef = useRef(null);

  // Web Speech API interfaces
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = getLangCode(language);

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputText(transcript);
        handleSend(transcript);
      };

      recognitionRef.current = recognition;
    }
  }, [language]);

  useEffect(() => {
    // Scroll chat to bottom on new messages
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    
    // Play voice for last message if it's from AI and not muted
    const lastMsg = chatHistory[chatHistory.length - 1];
    if (lastMsg && lastMsg.role === 'model' && !isMuted) {
      speakText(lastMsg.text);
    }
  }, [chatHistory]);

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // stop current speak
      // Strip markdown tags for cleaner audio
      const cleanText = text.replace(/[*#`_\-]/g, '');
      const utterance = new SpeechSynthesisUtterance(cleanText);
      
      // Attempt to pick a voice matching the target language
      const voices = window.speechSynthesis.getVoices();
      const code = getLangCode(language).split('-')[0];
      const matchedVoice = voices.find(v => v.lang.startsWith(code));
      if (matchedVoice) utterance.voice = matchedVoice;

      window.speechSynthesis.speak(utterance);
    }
  };

  const getLangCode = (lang) => {
    const codes = {
      'English': 'en-US',
      'Arabic': 'ar-QA',
      'Spanish': 'es-ES',
      'French': 'fr-FR',
      'German': 'de-DE',
      'Portuguese': 'pt-PT',
      'Hindi': 'hi-IN',
      'Japanese': 'ja-JP',
      'Chinese': 'zh-CN',
      'Korean': 'ko-KR',
      'Italian': 'it-IT',
      'Russian': 'ru-RU'
    };
    return codes[lang] || 'en-US';
  };

  const toggleListening = () => {
    if (!SpeechRecognition) {
      setStatusMessage('Speech recognition is not supported in this browser. Please try Chrome or Edge.');
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setStatusMessage('Listening...');
      recognitionRef.current?.start();
    }
  };

  const handleSend = async (textToSend) => {
    const message = textToSend || inputText;
    if (!message.trim()) return;

    setInputText('');
    setChatLoading(true);
    await sendChatMessage(message);
    setChatLoading(false);
  };

  return (
    <div className="glass-panel rounded-2xl p-6 flex flex-col h-[520px] border border-slate-800 relative overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center pb-4 border-b border-slate-800/80 mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="text-[#00F2FE] animate-pulse" size={20} />
          <div>
            <h3 className="font-bold text-slate-100 flex items-center gap-2">
              Gemini AI Stadium Copilot
            </h3>
            <p className="text-[10px] text-emerald-400 font-semibold tracking-wider uppercase">Voice Activated & Multilingual</p>
          </div>
        </div>
        
        {/* Config Toggles */}
        <div className="flex items-center gap-2">
          {/* Language Selector */}
          <div className="flex items-center gap-1.5 bg-slate-900/60 border border-slate-800 px-2 py-1 rounded-lg">
            <Languages size={14} className="text-slate-400" aria-hidden="true" />
            <select
              aria-label="Select language for the assistant"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-transparent text-xs text-slate-200 outline-none border-none cursor-pointer font-semibold"
            >
              {LANGUAGES_LIST.map(lang => (
                <option key={lang} value={lang} className="bg-slate-900 text-slate-200">{lang}</option>
              ))}
            </select>
          </div>

          {/* Voice Synthesis Mute Toggle */}
          <button
            type="button"
            onClick={() => {
              setIsMuted(!isMuted);
              if (!isMuted) window.speechSynthesis.cancel();
            }}
            aria-label={isMuted ? 'Unmute voice reader' : 'Mute voice reader'}
            className={`p-1.5 rounded-lg border transition ${isMuted ? 'border-slate-800 text-slate-500 hover:text-slate-300' : 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5'}`}
            title={isMuted ? "Unmute voice reader" : "Mute voice reader"}
          >
            {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto pr-2 space-y-4 mb-4 text-xs" role="log" aria-live="polite" aria-label="Assistant conversation history">
        {chatHistory.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl p-3.5 leading-relaxed shadow-md ${
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-[#00F2FE] to-[#4FACFE] text-slate-950 rounded-tr-none font-medium'
                  : 'bg-slate-900/80 border border-slate-800 text-slate-200 rounded-tl-none font-sans'
              }`}
            >
              {msg.role !== 'user' && (
                <div className="text-[9px] uppercase font-bold text-[#00F2FE] mb-1 tracking-wider">SmartStadium AI</div>
              )}
              <div className="whitespace-pre-line prose prose-invert prose-xs">
                {msg.text}
              </div>
            </div>
          </div>
        ))}
        {chatLoading && (
          <div className="flex justify-start">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl rounded-tl-none p-4 w-40 flex items-center justify-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00F2FE] animate-bounce"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#00F2FE] animate-bounce [animation-delay:0.2s]"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#00F2FE] animate-bounce [animation-delay:0.4s]"></span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Floating Listening Indicator */}
      {isListening && (
        <div className="absolute inset-x-0 bottom-16 flex justify-center pointer-events-none animate-fade-in">
          <div className="bg-[#00F2FE]/15 border border-[#00F2FE]/30 px-4 py-2 rounded-full flex items-center gap-3 backdrop-blur-md">
            <div className="voice-wave">
              <div className="voice-wave-bar"></div>
              <div className="voice-wave-bar"></div>
              <div className="voice-wave-bar"></div>
              <div className="voice-wave-bar"></div>
              <div className="voice-wave-bar"></div>
            </div>
            <span className="text-xs text-[#00F2FE] font-bold">Listening to you...</span>
          </div>
        </div>
      )}

      {/* Action Input Bar */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleListening}
          aria-label={isListening ? 'Stop microphone input' : 'Start microphone input'}
          className={`p-3 rounded-xl border transition duration-300 ${
            isListening
              ? 'bg-red-500/20 border-red-500 text-red-500 animate-pulse'
              : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-[#00F2FE]/50'
          }`}
          title="Toggle microphone"
        >
          {isListening ? <MicOff size={18} /> : <Mic size={18} />}
        </button>
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          aria-label="Ask SmartStadium AI"
          placeholder={`Ask anything in ${language}...`}
          className="flex-1 bg-slate-900/60 border border-slate-800/80 rounded-xl px-4 py-3 text-xs outline-none text-slate-100 placeholder-slate-500 focus:border-[#00F2FE]/50 transition"
        />
        <button
          type="button"
          onClick={() => handleSend()}
          aria-label="Send message to the assistant"
          className="p-3 rounded-xl bg-gradient-to-r from-[#00F2FE] to-[#00C6FF] text-slate-950 font-bold hover:shadow-[0_0_15px_rgba(0,242,254,0.4)] transition"
        >
          <Send size={18} />
        </button>
      </div>
      {statusMessage && (
        <div className="text-[10px] text-slate-300 mt-2" role="status" aria-live="polite">{statusMessage}</div>
      )}
    </div>
  );
};

export default VoiceAssistant;
