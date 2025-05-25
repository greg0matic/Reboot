import React, { useState, useRef } from 'react';
import RecordRTC from 'recordrtc';
import { Button } from '@/components/ui/button';
import { Mic, MicOff } from 'lucide-react';

interface VoiceRecorderProps {
  onTranscription: (text: string) => void;
  onRecordingStart?: () => void;
  onRecordingStop?: () => void;
}

export function VoiceRecorder({ onTranscription }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const recorderRef = useRef<RecordRTC>();
  const mediaStreamRef = useRef<MediaStream>();

  const startRecording = async () => {
    console.log('Starting recording process...');
    try {
      console.log('Requesting microphone access...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log('Microphone access granted');
      mediaStreamRef.current = stream;

      console.log('Initializing RecordRTC...');
      recorderRef.current = new RecordRTC(stream, {
        type: 'audio',
        mimeType: 'audio/webm',
        recorderType: RecordRTC.StereoAudioRecorder,
      });

      console.log('Starting RecordRTC recording...');
      recorderRef.current.startRecording();
      setIsRecording(true);
      onRecordingStart?.();
      console.log('Recording started successfully');
    } catch (err) {
      console.error('Error accessing microphone:', err);
    }
  };

  const stopRecording = () => {
    console.log('Stopping recording...');
    if (recorderRef.current) {
      recorderRef.current.stopRecording(async () => {
        console.log('Recording stopped, getting blob...');
        const blob = recorderRef.current!.getBlob();
        console.log('Audio blob size:', blob.size, 'bytes');

        const formData = new FormData();
        formData.append('audio', blob, 'recording.webm');
        console.log('FormData prepared with audio blob');

        try {
          console.log('Preparing transcription request...');

          // Log FormData details
          console.log('FormData contents:', {
            blobSize: blob.size,
            blobType: blob.type,
            formDataEntries: Array.from(formData.entries()).map(([key, value]) => ({
              key,
              type: value instanceof Blob ? 'Blob' : typeof value,
              size: value instanceof Blob ? value.size : null
            }))
          });

          console.log('Initiating fetch request to /api/transcribe...');
          const response = await fetch('/api/transcribe', {
            method: 'POST',
            body: formData,
            timeout: 60000
          }).catch(error => {
            console.error('Fetch request failed:', error);
            throw error;
          });

          console.log('Fetch request completed, status:', response.status);
          console.log('Transcription API response status:', response.status);

          if (!response.ok) {
            console.error('Transcription failed with status:', response.status);
            throw new Error(`Transcription failed: ${response.status}`);
          }

          console.log('Parsing transcription response...');
          const data = await response.json();
          if (data.text) {
            console.log('Transcription received:', data.text);
            console.log('Sending transcription to chat interface...');
            onTranscription(data.text);
          } else {
            console.error('No transcription text in response:', data);
            throw new Error('No transcription text received');
          }
        } catch (err) {
          console.error('Error in transcription process:', err);
        }

        console.log('Cleaning up media tracks...');
        mediaStreamRef.current?.getTracks().forEach(track => track.stop());
        setIsRecording(false);
        onRecordingStop?.();
        console.log('Recording cleanup complete');
      });
    }
  };

  if (isRecording) {
    return (
      <div className="flex gap-1">
        <button
          onClick={() => {
            mediaStreamRef.current?.getTracks().forEach(track => track.stop());
            setIsRecording(false);
            onRecordingStop?.();
          }}
          className="p-1.5"
        >
          <img 
            src="/erase.png"
            alt="Erase" 
            className="h-5 w-5"
          />
        </button>
        <button
          onClick={stopRecording}
          className="p-1.5"
        >
          <img 
            src="/accept.png"
            alt="Accept" 
            className="h-5 w-5"
          />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={startRecording}
      className="p-1.5"
    >
      <img 
        src="/microphone_black.png"
        alt="Microphone" 
        className="h-5 w-5"
      />
    </button>
  );
}