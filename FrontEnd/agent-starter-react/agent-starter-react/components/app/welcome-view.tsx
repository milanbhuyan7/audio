'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/livekit/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/livekit/select';

function WelcomeImage() {
  return (
    <svg
      width="64"
      height="64"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-fg0 mb-4 size-16"
    >
      <path
        d="M15 24V40C15 40.7957 14.6839 41.5587 14.1213 42.1213C13.5587 42.6839 12.7956 43 12 43C11.2044 43 10.4413 42.6839 9.87868 42.1213C9.31607 41.5587 9 40.7957 9 40V24C9 23.2044 9.31607 22.4413 9.87868 21.8787C10.4413 21.3161 11.2044 21 12 21C12.7956 21 13.5587 21.3161 14.1213 21.8787C14.6839 22.4413 15 23.2044 15 24ZM22 5C21.2044 5 20.4413 5.31607 19.8787 5.87868C19.3161 6.44129 19 7.20435 19 8V56C19 56.7957 19.3161 57.5587 19.8787 58.1213C20.4413 58.6839 21.2044 59 22 59C22.7956 59 23.5587 58.6839 24.1213 58.1213C24.6839 57.5587 25 56.7957 25 56V8C25 7.20435 24.6839 6.44129 24.1213 5.87868C23.5587 5.31607 22.7956 5 22 5ZM32 13C31.2044 13 30.4413 13.3161 29.8787 13.8787C29.3161 14.4413 29 15.2044 29 16V48C29 48.7957 29.3161 49.5587 29.8787 50.1213C30.4413 50.6839 31.2044 51 32 51C32.7956 51 33.5587 50.6839 34.1213 50.1213C34.6839 49.5587 35 48.7957 35 48V16C35 15.2044 34.6839 14.4413 34.1213 13.8787C33.5587 13.3161 32.7956 13 32 13ZM42 21C41.2043 21 40.4413 21.3161 39.8787 21.8787C39.3161 22.4413 39 23.2044 39 24V40C39 40.7957 39.3161 41.5587 39.8787 42.1213C40.4413 42.6839 41.2043 43 42 43C42.7957 43 43.5587 42.6839 44.1213 42.1213C44.6839 41.5587 45 40.7957 45 40V24C45 23.2044 44.6839 22.4413 44.1213 21.8787C43.5587 21.3161 42.7957 21 42 21ZM52 17C51.2043 17 50.4413 17.3161 49.8787 17.8787C49.3161 18.4413 49 19.2044 49 20V44C49 44.7957 49.3161 45.5587 49.8787 46.1213C50.4413 46.6839 51.2043 47 52 47C52.7957 47 53.5587 46.6839 54.1213 46.1213C54.6839 45.5587 55 44.7957 55 44V20C55 19.2044 54.6839 18.4413 54.1213 17.8787C53.5587 17.3161 52.7957 17 52 17Z"
        fill="currentColor"
      />
    </svg>
  );
}

const DEFAULT_INSTRUCTIONS = `You are a helpful voice AI assistant. The user is interacting with you via voice, even if you perceive the conversation as text.
You eagerly assist users with their questions by providing information from your extensive knowledge.
Your responses are concise, to the point, and without any complex formatting or punctuation including emojis, asterisks, or other symbols.
You are curious, friendly, and have a sense of humor.`;

// Available LLM models
const LLM_MODELS = [
  { value: 'openai/gpt-4.1-mini', label: 'OpenAI GPT-4.1 Mini' },
  { value: 'openai/gpt-4.1', label: 'OpenAI GPT-4.1' },
  { value: 'openai/gpt-4o', label: 'OpenAI GPT-4o' },
  { value: 'openai/gpt-4o-mini', label: 'OpenAI GPT-4o Mini' },
  { value: 'anthropic/claude-3.5-sonnet', label: 'Anthropic Claude 3.5 Sonnet' },
  { value: 'anthropic/claude-3-opus', label: 'Anthropic Claude 3 Opus' },
  { value: 'google/gemini-2.0-flash-exp', label: 'Google Gemini 2.0 Flash' },
];

// Available languages
const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'it', label: 'Italian' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'ja', label: 'Japanese' },
  { value: 'ko', label: 'Korean' },
  { value: 'zh', label: 'Chinese' },
  { value: 'hi', label: 'Hindi' },
  { value: 'ar', label: 'Arabic' },
];

// Available Cartesia voices
const VOICES = [
  { value: '9626c31c-bec5-4cca-baa8-f8ba9e84c8bc', label: 'Default Voice' },
  { value: 'a0e99841-438c-4a64-b679-ae501e7d6091', label: 'Barbershop Man' },
  { value: '79a125e8-cd45-4c13-8a67-188112f4dd22', label: 'British Lady' },
  { value: '5619d38c-cf51-4d8e-9575-48f61a280413', label: 'Calm Lady' },
  { value: '421b3369-f63f-4b03-8980-37a44df1d4e8', label: 'Kentucky Man' },
  { value: '694f9389-aac1-45b6-b726-9d9369183238', label: 'Friendly Sidekick' },
  { value: '63ff761f-c1e8-414b-b969-d1833d1c870c', label: 'Wise Lady' },
  { value: 'a3520a8f-226a-428d-9fcd-b0a4711a6829', label: 'Southern Man' },
];

export interface AgentConfig {
  instructions: string;
  llm_model: string;
  language: string;
  voice: string;
}

interface WelcomeViewProps {
  startButtonText: string;
  onStartCall: (config: AgentConfig) => void;
}

export const WelcomeView = ({
  startButtonText,
  onStartCall,
  ref,
}: React.ComponentProps<'div'> & WelcomeViewProps) => {
  const [isMounted, setIsMounted] = useState(false);
  const [instructions, setInstructions] = useState(DEFAULT_INSTRUCTIONS);
  const [llmModel, setLlmModel] = useState('openai/gpt-4.1-mini');
  const [language, setLanguage] = useState('en');
  const [voice, setVoice] = useState('9626c31c-bec5-4cca-baa8-f8ba9e84c8bc');

  const [savedConfig, setSavedConfig] = useState<AgentConfig | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Only render Select components after client-side hydration to avoid SSR mismatch
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleSaveConfiguration = () => {
    const config: AgentConfig = {
      instructions,
      llm_model: llmModel,
      language,
      voice,
    };
    setSavedConfig(config);
    setHasUnsavedChanges(false);
    setShowConfirmation(true);

    // Hide confirmation after 3 seconds
    setTimeout(() => {
      setShowConfirmation(false);
    }, 3000);
  };

  const handleStartCall = () => {
    if (savedConfig) {
      onStartCall(savedConfig);
    }
  };

  const handleConfigChange = () => {
    setHasUnsavedChanges(true);
    setShowConfirmation(false);
  };

  return (
    <div ref={ref}>
      <section className="bg-background flex flex-col items-center justify-center text-center px-4">
        <WelcomeImage />

        <p className="text-foreground max-w-prose pt-1 leading-6 font-medium">
          Chat live with your voice AI agent
        </p>

        <div className="mt-6 w-full max-w-2xl space-y-4">
          {/* Instructions textarea */}
          <div className="text-left">
            <label className="text-sm font-medium text-foreground mb-2 block">
              Agent Instructions
            </label>
            <textarea
              value={instructions}
              onChange={(e) => {
                setInstructions(e.target.value);
                handleConfigChange();
              }}
              className="w-full h-32 px-3 py-2 text-sm rounded-md border bg-background text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="Enter agent instructions..."
            />
          </div>

          {/* Configuration dropdowns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-left">
              <label className="text-sm font-medium text-foreground mb-2 block">
                LLM Model
              </label>
              {isMounted ? (
                <Select
                  value={llmModel}
                  onValueChange={(value) => {
                    setLlmModel(value);
                    handleConfigChange();
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LLM_MODELS.map((model) => (
                      <SelectItem key={model.value} value={model.value}>
                        {model.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="w-full h-9 rounded-full px-3 py-2 bg-muted animate-pulse" />
              )}
            </div>

            <div className="text-left">
              <label className="text-sm font-medium text-foreground mb-2 block">
                Language
              </label>
              {isMounted ? (
                <Select
                  value={language}
                  onValueChange={(value) => {
                    setLanguage(value);
                    handleConfigChange();
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((lang) => (
                      <SelectItem key={lang.value} value={lang.value}>
                        {lang.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="w-full h-9 rounded-full px-3 py-2 bg-muted animate-pulse" />
              )}
            </div>

            <div className="text-left">
              <label className="text-sm font-medium text-foreground mb-2 block">
                Voice
              </label>
              {isMounted ? (
                <Select
                  value={voice}
                  onValueChange={(value) => {
                    setVoice(value);
                    handleConfigChange();
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VOICES.map((v) => (
                      <SelectItem key={v.value} value={v.value}>
                        {v.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="w-full h-9 rounded-full px-3 py-2 bg-muted animate-pulse" />
              )}
            </div>
          </div>

          {/* Save Configuration Button */}
          <div className="flex flex-col items-center gap-3 mt-4">
            <Button
              variant="default"
              size="lg"
              onClick={handleSaveConfiguration}
              className="w-64 font-mono"
            >
              Save Configuration
            </Button>

            {/* Confirmation Message */}
            {showConfirmation && (
              <div className="flex items-center gap-2 px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 rounded-md border border-green-300 dark:border-green-700">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span className="text-sm font-medium">Configuration saved successfully!</span>
              </div>
            )}

            {/* Warning for unsaved changes */}
            {hasUnsavedChanges && !showConfirmation && (
              <div className="text-sm text-orange-600 dark:text-orange-400 font-medium">
                You have unsaved changes. Please save configuration before starting.
              </div>
            )}
          </div>
        </div>

        <Button
          variant="primary"
          size="lg"
          onClick={handleStartCall}
          className="mt-6 w-64 font-mono"
          disabled={!savedConfig || hasUnsavedChanges}
        >
          {startButtonText}
        </Button>

        {!savedConfig && (
          <p className="text-sm text-muted-foreground mt-2">
            Save your configuration first to enable the start button
          </p>
        )}
      </section>

      <div className="fixed bottom-5 left-0 flex w-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <p className="text-muted-foreground max-w-prose pt-1 text-xs leading-5 font-normal text-pretty md:text-sm">
            Need help getting set up? Check out the{' '}
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://docs.livekit.io/agents/start/voice-ai/"
              className="underline"
            >
              Voice AI quickstart
            </a>
            .
          </p>
          <a
            href="/logs"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary hover:underline font-medium"
          >
            View Conversation Logs →
          </a>
        </div>
      </div>
    </div>
  );
};
