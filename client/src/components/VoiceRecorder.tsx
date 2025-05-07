
import React, { useState, useRef } from 'react';
import RecordRTC from 'recordrtc';
import { Button } from '@/components/ui/button';
import { Mic, MicOff } from 'lucide-react';

interface VoiceRecorderProps {
  onTranscription: (text: string) => void;
}

export function VoiceRecorder({ onTranscription }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const recorderRef = useRef<RecordRTC>();
  const mediaStreamRef = useRef<MediaStream>();

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      
      recorderRef.current = new RecordRTC(stream, {
        type: 'audio',
        mimeType: 'audio/webm',
        recorderType: RecordRTC.StereoAudioRecorder,
      });
      
      recorderRef.current.startRecording();
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      // Just log to console and continue silently
    }
  };

  const stopRecording = () => {
    if (recorderRef.current) {
      recorderRef.current.stopRecording(async () => {
        const blob = recorderRef.current!.getBlob();
        const formData = new FormData();
        formData.append('audio', blob, 'recording.webm');

        try {
          const response = await fetch('/api/transcribe', {
            method: 'POST',
            body: formData,
            timeout: 30000 // 30 second timeout
          });
          
          if (!response.ok) {
            console.error('Transcription failed with status:', response.status);
            throw new Error(`Transcription failed: ${response.status}`);
          }
          
          const data = await response.json();
          if (data.text) {
            console.log('Received transcription:', data.text);
            onTranscription(data.text);
          } else {
            console.error('No transcription text in response:', data);
            throw new Error('No transcription text received');
          }
        } catch (err) {
          console.error('Error transcribing audio:', err);
          // Just log to console and continue
          startRecording();
        }

        mediaStreamRef.current?.getTracks().forEach(track => track.stop());
        setIsRecording(false);
      });
    }
  };

  return (
    <Button
      onClick={isRecording ? stopRecording : startRecording}
      variant={isRecording ? "destructive" : "default"}
      size="icon"
      className="h-12 w-12"
    >
      {isRecording ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
    </Button>
  );
}
