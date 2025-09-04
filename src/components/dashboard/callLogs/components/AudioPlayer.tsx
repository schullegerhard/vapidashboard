import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Play, Pause, Download, SkipBack, SkipForward } from 'lucide-react';
import { VapiCall } from '@/types/vapi';
import { formatDuration } from './utils';

interface AudioPlayerProps {
  call: VapiCall;
  actualDuration: number;
  isLight?: boolean;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ call, actualDuration, isLight = false }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [scrubberPosition, setScrubberPosition] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const waveformRef = useRef<HTMLDivElement>(null);

  // Audio event handlers
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => {
      // Duration is already passed as prop
    };
    const handleLoadStart = () => setIsLoading(true);
    const handleCanPlay = () => setIsLoading(false);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const handleError = () => {
      setIsLoading(false);
      setIsPlaying(false);
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('loadstart', handleLoadStart);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('loadstart', handleLoadStart);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, [call?.recordingUrl]);

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio || !call?.recordingUrl) return;

    try {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        await audio.play();
        setIsPlaying(true);
      }
    } catch (error) {
      setIsPlaying(false);
    }
  };

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!waveformRef.current || actualDuration === 0) return;
    
    const rect = waveformRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newPosition = (clickX / rect.width) * 100;
    const newTime = (clickX / rect.width) * actualDuration;
    
    setScrubberPosition(newPosition);
    
    // Update audio time if audio exists
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsDragging(true);
    handleWaveformClick(e);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging || !waveformRef.current) return;
    handleWaveformClick(e);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    setShowSpeedMenu(false);
    const audio = audioRef.current;
    if (audio) {
      audio.playbackRate = speed;
    }
  };

  const skipTime = (seconds: number) => {
    const audio = audioRef.current;
    if (audio) {
      const newTime = Math.max(0, Math.min(actualDuration, currentTime + seconds));
      audio.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  // Update scrubber position based on current time
  useEffect(() => {
    if (actualDuration > 0 && !isDragging) {
      setScrubberPosition((currentTime / actualDuration) * 100);
    }
  }, [currentTime, actualDuration, isDragging]);

  const handleDownloadRecording = () => {
    if (!call?.recordingUrl) {
      return;
    }

    // Create a temporary link to download the recording
    const link = document.createElement('a');
    link.href = call.recordingUrl;
    link.download = `call-recording-${call.id}.mp3`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className={`text-lg font-semibold ${isLight ? 'text-gray-900' : 'text-white'}`}>Recording</h3>
        <div className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
          {formatDuration(currentTime)} : {formatDuration(actualDuration)}
        </div>
      </div>

      {/* Waveform Visualization */}
      <div className={`${isLight ? 'bg-gray-100' : 'bg-gray-800'} rounded-lg p-6 space-y-4`}>
        <div 
          ref={waveformRef}
          className={`relative h-24 ${isLight ? 'bg-gray-200' : 'bg-gray-900'} rounded overflow-hidden cursor-pointer select-none`}
          onClick={handleWaveformClick}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Waveform bars */}
          <div className="absolute inset-0 flex items-center justify-center">
            {/* Orange waveform bars */}
            <div className="flex items-center space-x-1 h-full">
              {[...Array(50)].map((_, i) => (
                <div
                  key={`orange-${i}`}
                  className="bg-orange-500 rounded-sm transition-opacity duration-200"
                  style={{
                    width: '3px',
                    height: `${Math.random() * 60 + 20}%`,
                    opacity: i < (scrubberPosition / 100) * 50 ? 1 : 0.3
                  }}
                />
              ))}
            </div>
            {/* Teal waveform bars */}
            <div className="flex items-center space-x-1 h-full ml-2">
              {[...Array(50)].map((_, i) => (
                <div
                  key={`teal-${i}`}
                  className="bg-teal-400 rounded-sm transition-opacity duration-200"
                  style={{
                    width: '3px',
                    height: `${Math.random() * 40 + 10}%`,
                    opacity: i < (scrubberPosition / 100) * 50 ? 1 : 0.3
                  }}
                />
              ))}
            </div>
          </div>
          
          {/* Scrubber line and time indicator */}
          <div 
            className="absolute top-0 bottom-0 w-0.5 bg-white z-10 transition-all duration-100"
            style={{ left: `${scrubberPosition}%` }}
          >
            {/* Time indicator tooltip */}
            <div className={`absolute -top-8 left-1/2 transform -translate-x-1/2 ${isLight ? 'bg-gray-500' : 'bg-gray-700'} text-white text-xs px-2 py-1 rounded whitespace-nowrap`}>
              {formatDuration((scrubberPosition / 100) * actualDuration)}
            </div>
          </div>
          
          {/* Time markers */}
          <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-gray-500 px-2">
            <span>0</span>
            <span>10</span>
            <span>20</span>
            <span>30</span>
          </div>
        </div>

        {/* Audio Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Skip backward 10s */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => skipTime(-10)}
              className={`w-10 h-10 rounded-full ${isLight ? 'bg-gray-300 hover:bg-gray-400 text-gray-700 hover:text-gray-900' : 'bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white'} p-0 flex items-center justify-center`}
            >
              <div className="flex items-center">
                <SkipBack className="w-3 h-3" />
                <span className="text-xs ml-0.5">10</span>
              </div>
            </Button>

            {/* Play/Pause button */}
            <Button
              variant="ghost"
              size="lg"
              onClick={togglePlayback}
              className="w-12 h-12 rounded-full bg-teal-500 hover:bg-teal-600 text-white p-0"
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5 ml-0.5" />
              )}
            </Button>

            {/* Skip forward 10s */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => skipTime(10)}
              className={`w-10 h-10 rounded-full ${isLight ? 'bg-gray-300 hover:bg-gray-400 text-gray-700 hover:text-gray-900' : 'bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white'} p-0 flex items-center justify-center`}
            >
              <div className="flex items-center">
                <SkipForward className="w-3 h-3" />
                <span className="text-xs ml-0.5">10</span>
              </div>
            </Button>

            {/* Playback speed toggle */}
            <Popover open={showSpeedMenu} onOpenChange={setShowSpeedMenu}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={`w-12 h-10 rounded-full ${isLight ? 'bg-gray-300 hover:bg-gray-400 text-gray-700' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'} hover:text-white text-xs font-medium`}
                >
                  {playbackSpeed}x
                </Button>
              </PopoverTrigger>
              <PopoverContent className={`w-32 p-1 ${isLight ? 'bg-white border-gray-300' : 'bg-gray-800 border-gray-700'}`} align="center">
                <div className="space-y-1">
                  {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((speed) => (
                    <Button
                      key={speed}
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSpeedChange(speed)}
                      className={`w-full justify-start text-xs ${
                        playbackSpeed === speed 
                          ? 'bg-teal-600 text-white' 
                          : `${isLight ? 'text-gray-700 hover:text-gray-900 hover:bg-gray-200' : 'text-gray-300 hover:text-white hover:bg-gray-700'}`
                      }`}
                    >
                      {speed}x
                    </Button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDownloadRecording}
            className={`${isLight ? 'text-gray-600 hover:text-gray-900' : 'text-gray-400 hover:text-white'} flex items-center gap-2`}
            disabled={!call.recordingUrl}
          >
            <Download className="h-4 w-4" />
            <span className="text-sm">Audio</span>
          </Button>
        </div>

        {/* Hidden Audio Element */}
        {call?.recordingUrl && (
          <audio
            ref={audioRef}
            src={call.recordingUrl}
            preload="metadata"
            style={{ display: 'none' }}
          />
        )}
      </div>
    </div>
  );
};

export default AudioPlayer; 