import React, { useState, useRef } from 'react';
import RecordRTC from 'recordrtc';

interface VoiceRecorderProps {
  onTranscription: (text: string) => void;
  onRecordingStart?: () => void;
  onRecordingStop?: () => void;
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
}

export function VoiceRecorder({ 
  onTranscription, 
  onRecordingStart, 
  onRecordingStop,
  isRecording,
  onStartRecording,
  onStopRecording
}: VoiceRecorderProps) {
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
      onStartRecording();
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
          console.log('Initiating fetch request to /api/transcribe...');
          const response = await fetch('/api/transcribe', {
            method: 'POST',
            body: formData,
            timeout: 60000
          });

          console.log('Fetch request completed, status:', response.status);

          if (!response.ok) {
            console.error('Transcription failed with status:', response.status);
            throw new Error(`Transcription failed: ${response.status}`);
          }

          const data = await response.json();
          if (data.text) {
            console.log('Transcription received:', data.text);
            // Only call onTranscription if recording is still active
            if (isRecording) {
              onTranscription(data.text);
            }
          } else {
            console.error('No transcription text in response:', data);
            throw new Error('No transcription text received');
          }
        } catch (err) {
          console.error('Error in transcription process:', err);
        }

        console.log('Cleaning up media tracks...');
        mediaStreamRef.current?.getTracks().forEach(track => track.stop());
        onStopRecording();
        onRecordingStop?.();
        console.log('Recording cleanup complete');
      });
    }
  };

  React.useEffect(() => {
    if (isRecording) {
      startRecording();
    } else {
      if (recorderRef.current && mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
        if (recorderRef.current.state !== 'stopped') {
          recorderRef.current.stopRecording();
        }
      }
    }
  }, [isRecording]);

  return null;
}