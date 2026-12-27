import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { TtsVoiceInfo, TtsSynthesizeResponse } from '../types';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import {
  Volume2,
  Play,
  Pause,
  Download,
  Copy,
  Sparkles,
  Sliders,
  AudioWaveform,
  Check,
} from 'lucide-react';

const TTS_SAMPLE_PHRASES = [
  {
    category: 'مکالمه روزمره',
    text: "Good morning! How are you doing today? I was wondering if you could help me with directions to the city museum.",
  },
  {
    category: 'سفارش در رستوران',
    text: "Hi there, could I please get a medium vanilla latte with oat milk, and a warm chocolate croissant to go?",
  },
  {
    category: 'مصاحبه کاری',
    text: "I have over five years of experience designing scalable frontend architectures and working with international engineering teams.",
  },
  {
    category: 'تست تلفظ و سرعت',
    text: "Peter Piper picked a peck of pickled peppers. How many pickled peppers did Peter Piper pick?",
  },
];

export const VoiceLabPage: React.FC = () => {
  const { success, error: toastError } = useToast();

  // ===================== TTS STATE =====================
  const [voices, setVoices] = useState<TtsVoiceInfo[]>([]);
  const [selectedVoiceId, setSelectedVoiceId] = useState<number>(0);
  const [ttsText, setTtsText] = useState<string>(
    "Hello! Welcome to AI Speaking. You can test my voice and pitch right here to ensure the speech model sounds natural."
  );
  const [ttsSpeed, setTtsSpeed] = useState<number>(1.0);
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);
  const [ttsResult, setTtsResult] = useState<TtsSynthesizeResponse | null>(null);
  const [voiceFilter, setVoiceFilter] = useState<'ALL' | 'FEMALE' | 'MALE' | 'US' | 'UK'>('ALL');
  const [voiceSearch, setVoiceSearch] = useState<string>('');

  // TTS Audio Player State
  const [isPlayingTts, setIsPlayingTts] = useState<boolean>(false);
  const [ttsCurrentTime, setTtsCurrentTime] = useState<number>(0);
  const [ttsDuration, setTtsDuration] = useState<number>(0);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);

  // Quick Voice Preview State
  const [previewVoiceId, setPreviewVoiceId] = useState<number | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // Load Voices on Mount
  useEffect(() => {
    const fetchVoices = async () => {
      try {
        const data = await api.getTtsVoices();
        setVoices(data);
        if (data.length > 0) {
          setSelectedVoiceId(data[0].id);
        }
      } catch (err: any) {
        toastError(err.message || 'خطا در بارگذاری صداها');
      }
    };
    fetchVoices();
  }, [toastError]);

  // Clean up audio when unmounting
  useEffect(() => {
    return () => {
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
      }
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
    };
  }, []);

  // Filtered Voices list
  const filteredVoices = voices.filter((v) => {
    const matchesFilter =
      voiceFilter === 'ALL' ||
      (voiceFilter === 'FEMALE' && (v.gender === 'FEMALE' || v.gender === 'Woman')) ||
      (voiceFilter === 'MALE' && (v.gender === 'MALE' || v.gender === 'Man')) ||
      (voiceFilter === 'US' && (v.accent === 'AMERICAN' || v.accent === 'US')) ||
      (voiceFilter === 'UK' && (v.accent === 'BRITISH' || v.accent === 'UK'));

    const matchesSearch =
      voiceSearch.trim() === '' ||
      v.name.toLowerCase().includes(voiceSearch.toLowerCase()) ||
      v.code.toLowerCase().includes(voiceSearch.toLowerCase()) ||
      v.description.toLowerCase().includes(voiceSearch.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const selectedVoice = voices.find((v) => v.id === selectedVoiceId) || voices[0];

  // ========================================================
  // TTS METHODS
  // ========================================================
  const handleSynthesize = async () => {
    if (!ttsText.trim()) {
      toastError('لطفاً متنی برای تبدیل به گفتار وارد کنید.');
      return;
    }

    setIsSynthesizing(true);
    try {
      const result = await api.synthesizeTts({
        text: ttsText.trim(),
        voiceId: selectedVoiceId,
        speed: ttsSpeed,
      });
      setTtsResult(result);
      success(`صدا برای «${result.voiceName}» با موفقیت تولید شد.`);

      // Auto play after synthesis
      setTimeout(() => {
        if (ttsAudioRef.current) {
          ttsAudioRef.current.src = result.audioUrl;
          ttsAudioRef.current.play().catch(() => {});
          setIsPlayingTts(true);
        }
      }, 100);
    } catch (err: any) {
      toastError(err.message || 'خطا در تبدیل متن به گفتار');
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleQuickPreview = (voice: TtsVoiceInfo, e: React.MouseEvent) => {
    e.stopPropagation();

    if (previewVoiceId === voice.id) {
      // Toggle pause
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      setPreviewVoiceId(null);
      return;
    }

    setPreviewVoiceId(voice.id);
    const sampleText = `Hi, I am ${voice.name}. Nice to meet you!`;
    const previewUrl = `/api/v2/tts/speak?text=${encodeURIComponent(sampleText)}&voiceId=${voice.id}&speed=1.0`;

    if (!previewAudioRef.current) {
      previewAudioRef.current = new Audio();
    }
    previewAudioRef.current.src = previewUrl;
    previewAudioRef.current.onended = () => setPreviewVoiceId(null);
    previewAudioRef.current.onerror = () => {
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(sampleText);
        utterance.lang = voice.accent === 'BRITISH' || voice.accent === 'UK' ? 'en-GB' : 'en-US';
        utterance.onend = () => setPreviewVoiceId(null);
        utterance.onerror = () => setPreviewVoiceId(null);
        window.speechSynthesis.speak(utterance);
      } else {
        setPreviewVoiceId(null);
        toastError(`خطا در پیش‌شنوایی صدای ${voice.name}`);
      }
    };
    previewAudioRef.current.play().catch(() => {
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(sampleText);
        utterance.lang = voice.accent === 'BRITISH' || voice.accent === 'UK' ? 'en-GB' : 'en-US';
        utterance.onend = () => setPreviewVoiceId(null);
        utterance.onerror = () => setPreviewVoiceId(null);
        window.speechSynthesis.speak(utterance);
      } else {
        setPreviewVoiceId(null);
      }
    });
  };

  const toggleTtsPlay = () => {
    if (!ttsAudioRef.current) return;
    if (isPlayingTts) {
      ttsAudioRef.current.pause();
      setIsPlayingTts(false);
    } else {
      ttsAudioRef.current.play().catch(() => {});
      setIsPlayingTts(true);
    }
  };

  const handleCopyLink = () => {
    if (!ttsResult) return;
    const fullUrl = `${window.location.origin}${ttsResult.audioUrl}`;
    navigator.clipboard.writeText(fullUrl);
    success('لینک صوت در کلیپ‌بورد کپی شد.');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/30">
              <AudioWaveform className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900 dark:text-[#f1f3f5]">
              آزمایشگاه صوت (TTS)
            </h1>
          </div>
        </div>

        {/* Status badges */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="purple" size="md">
            <Volume2 className="w-3.5 h-3.5" />
            Kokoro TTS ({voices.length || 28} صدا)
          </Badge>
        </div>
      </div>

      {/* ========================================================
          TEXT-TO-SPEECH (TTS)
          ======================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Voice Explorer Catalog */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-[#202125] rounded-2xl border border-slate-200 dark:border-[#2d3037] p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    انتخاب صدای گوینده
                  </h3>
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  {filteredVoices.length} از {voices.length} صدا
                </span>
              </div>

              {/* Filters */}
              <div className="space-y-2 mb-3">
                <input
                  type="text"
                  placeholder="جستجوی صدا (نام، لهجه، ویژگی)..."
                  value={voiceSearch}
                  onChange={(e) => setVoiceSearch(e.target.value)}
                  className="w-full text-xs rounded-xl bg-slate-50 dark:bg-[#24262b] border border-slate-200 dark:border-[#363842] px-3 py-2 text-slate-800 dark:text-[#f1f3f5] focus:outline-none focus:border-indigo-500 placeholder:text-slate-400 dark:placeholder-[#858a94]"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  {(['ALL', 'FEMALE', 'MALE', 'US', 'UK'] as const).map((filter) => {
                    const label =
                      filter === 'ALL'
                        ? 'همه'
                        : filter === 'FEMALE'
                        ? '👩 زن'
                        : filter === 'MALE'
                        ? '👨 مرد'
                        : filter === 'US'
                        ? '🇺🇸 آمریکا'
                        : '🇬🇧 بریتانیا';
                    return (
                      <button
                        key={filter}
                        onClick={() => setVoiceFilter(filter)}
                        className={`text-xs px-2.5 py-1 rounded-lg transition-all ${
                          voiceFilter === filter
                            ? 'bg-indigo-600 text-white font-medium'
                            : 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Voices List */}
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {filteredVoices.map((voice) => {
                  const isSelected = selectedVoiceId === voice.id;
                  const isPreviewing = previewVoiceId === voice.id;

                  return (
                    <div
                      key={voice.id}
                      onClick={() => setSelectedVoiceId(voice.id)}
                      className={`p-3 rounded-xl border transition-all duration-150 cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-indigo-50/70 dark:bg-indigo-500/10 border-indigo-500 shadow-xs'
                          : 'bg-white dark:bg-[#24262b]/60 border-slate-200 dark:border-[#2d3037] hover:border-slate-300 dark:hover:border-[#363842]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Volume2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {voice.name}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              (ID: {voice.id})
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {voice.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          variant={
                            voice.accent === 'AMERICAN' || voice.accent === 'US'
                              ? 'info'
                              : 'purple'
                          }
                          size="sm"
                        >
                          {voice.accent === 'AMERICAN' || voice.accent === 'US'
                            ? '🇺🇸 US'
                            : '🇬🇧 UK'}
                        </Badge>

                        {/* Quick Listen Button */}
                        <button
                          type="button"
                          onClick={(e) => handleQuickPreview(voice, e)}
                          title="پیش‌شنوایی سریع صدا"
                          className={`p-1.5 rounded-lg border transition-colors ${
                            isPreviewing
                              ? 'bg-amber-500 text-white border-amber-600'
                              : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {isPreviewing ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Synthesis Studio & Audio Player */}
          <div className="lg:col-span-7 space-y-5">
            {/* Active Voice Card */}
            {selectedVoice && (
              <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent p-4 rounded-2xl border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {selectedVoice.name}
                      </span>
                      <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/20 px-2 py-0.5 rounded">
                        کد: {selectedVoice.code}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {selectedVoice.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Badge variant="purple" size="md">
                    {selectedVoice.gender === 'FEMALE' || selectedVoice.gender === 'Woman'
                      ? 'زن'
                      : 'مرد'}
                  </Badge>
                  <Badge variant="info" size="md">
                    {selectedVoice.accent === 'AMERICAN' || selectedVoice.accent === 'US'
                      ? 'لهجه آمریکایی'
                      : 'لهجه بریتانیایی'}
                  </Badge>
                </div>
              </div>
            )}

            {/* Input Studio */}
            <div className="bg-white dark:bg-[#202125] rounded-2xl border border-slate-200 dark:border-[#2d3037] p-5 shadow-xs space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    متن انگلیسی جهت تولید گفتار (Synthesis Text)
                  </label>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {ttsText.length} کاراکتر
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={ttsText}
                  onChange={(e) => setTtsText(e.target.value)}
                  placeholder="Enter English text to synthesize..."
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#24262b] border border-slate-300 dark:border-[#363842] p-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-500"
                  dir="ltr"
                />
              </div>

              {/* Preset Sample Prompts */}
              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1.5">
                  جملات نمونه پیشنهادی برای تست سریع:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TTS_SAMPLE_PHRASES.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setTtsText(sample.text)}
                      className="text-right p-2.5 rounded-xl border border-slate-200 dark:border-[#2d3037] bg-slate-50 dark:bg-[#24262b]/60 hover:bg-slate-100 dark:hover:bg-[#282a30] transition-colors group"
                    >
                      <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">
                        {sample.category}
                      </span>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1" dir="ltr">
                        {sample.text}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Speed Slider */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-slate-500" />
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      سرعت پخش صدا (Speed)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {ttsSpeed.toFixed(2)}x
                    </span>
                    {ttsSpeed !== 1.0 && (
                      <button
                        type="button"
                        onClick={() => setTtsSpeed(1.0)}
                        className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        (تنظیم مجدد ۱.۰x)
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.05"
                  value={ttsSpeed}
                  onChange={(e) => setTtsSpeed(parseFloat(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              {/* Generate Button */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleSynthesize}
                  isLoading={isSynthesizing}
                  icon={<Sparkles className="w-4 h-4" />}
                >
                  تولید گفتار با مدل Kokoro-82M
                </Button>
              </div>
            </div>

            {/* Generated Audio Player Result Card */}
            {ttsResult && (
              <div className="bg-white dark:bg-[#202125] rounded-2xl border border-indigo-200 dark:border-indigo-500/30 p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      خروجی صوتی تولید شده
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopyLink}
                      className="text-xs text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 p-1.5 rounded-lg border border-slate-200 dark:border-[#2d3037] hover:bg-slate-50 dark:hover:bg-[#282a30]"
                      title="کپی لینک مستقیم فایل صوت"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      کپی لینک
                    </button>
                    <a
                      href={ttsResult.audioUrl}
                      download={`kokoro_${selectedVoice?.code || 'voice'}.wav`}
                      className="text-xs text-white bg-indigo-600 hover:bg-indigo-700 flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium shadow-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      دانلود WAV
                    </a>
                  </div>
                </div>

                {/* Custom Audio Player UI */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#24262b] border border-slate-200 dark:border-[#2d3037] flex flex-col gap-3">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={toggleTtsPlay}
                      className="w-12 h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/20 transition-transform active:scale-95"
                    >
                      {isPlayingTts ? (
                        <Pause className="w-5 h-5" />
                      ) : (
                        <Play className="w-5 h-5 ml-0.5" />
                      )}
                    </button>

                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>{ttsCurrentTime.toFixed(1)}s</span>
                        <span>{ttsDuration.toFixed(1)}s</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max={ttsDuration || 100}
                        step="0.1"
                        value={ttsCurrentTime}
                        onChange={(e) => {
                          const time = parseFloat(e.target.value);
                          setTtsCurrentTime(time);
                          if (ttsAudioRef.current) {
                            ttsAudioRef.current.currentTime = time;
                          }
                        }}
                        className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Hidden HTML audio element */}
                  <audio
                    ref={ttsAudioRef}
                    onTimeUpdate={() => {
                      if (ttsAudioRef.current) {
                        setTtsCurrentTime(ttsAudioRef.current.currentTime);
                      }
                    }}
                    onLoadedMetadata={() => {
                      if (ttsAudioRef.current) {
                        setTtsDuration(ttsAudioRef.current.duration);
                      }
                    }}
                    onEnded={() => setIsPlayingTts(false)}
                  />
                </div>

                {/* Technical Telemetry */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#24262b] border border-slate-200 dark:border-[#2d3037]">
                    <span className="text-[10px] text-slate-400 block">مدت زمان صوت</span>
                    <span className="text-xs font-bold tabular-nums text-slate-800 dark:text-slate-200">
                      {ttsResult.durationMs.toLocaleString()} ms
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#24262b] border border-slate-200 dark:border-[#2d3037]">
                    <span className="text-[10px] text-slate-400 block">نرخ نمونه‌برداری</span>
                    <span className="text-xs font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {ttsResult.sampleRate.toLocaleString()} Hz (24kHz)
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#24262b] border border-slate-200 dark:border-[#2d3037]">
                    <span className="text-[10px] text-slate-400 block">شناسه و نام صدا</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block">
                      {ttsResult.voiceName} ({ttsResult.voiceId})
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#24262b] border border-slate-200 dark:border-[#2d3037]">
                    <span className="text-[10px] text-slate-400 block">قالب خروجی</span>
                    <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      16-bit Mono WAV
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

    </div>
  );
};
