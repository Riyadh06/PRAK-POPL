import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { IconSend, IconStop } from '../../components/icons';

interface ChatInputProps {
  disabled?: boolean;
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}

const MAX_LENGTH = 4000;

export default function ChatInput({
  disabled,
  isStreaming,
  onSend,
  onStop,
}: ChatInputProps) {
  const [value, setValue] = useState('');

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || isStreaming || disabled) return;
    onSend(trimmed);
    setValue('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <form className="ai-input-form" onSubmit={handleSubmit}>
      <div className="ai-input-box">
        <textarea
          rows={2}
          maxLength={MAX_LENGTH}
          value={value}
          disabled={disabled}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Tanyakan materi kuliah, tugas yang belum selesai, jadwal hari ini, atau minta rekomendasi belajar..."
          aria-label="Pesan untuk StudyTrack AI"
        />
        <div className="ai-input-actions">
          <span className="ai-char-count">
            {value.length}/{MAX_LENGTH} · Enter untuk kirim
          </span>
          {isStreaming ? (
            <button
              type="button"
              className="btn danger-btn sm"
              onClick={onStop}
              aria-label="Hentikan respons AI"
            >
              <IconStop size={14} /> Hentikan
            </button>
          ) : (
            <button
              type="submit"
              className="btn primary sm"
              disabled={!value.trim() || disabled}
              aria-label="Kirim pesan"
            >
              <IconSend size={15} /> Kirim
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
