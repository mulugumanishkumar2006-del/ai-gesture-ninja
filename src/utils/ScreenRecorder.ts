export class ScreenRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  public isRecording = false;

  constructor() {}

  public start(canvas: HTMLCanvasElement) {
    if (this.isRecording) return;
    this.recordedChunks = [];

    try {
      // 1. Capture the canvas stream at 30 FPS
      const canvasStream = (canvas as any).captureStream ? (canvas as any).captureStream(30) : null;
      if (!canvasStream) {
        throw new Error('Canvas captureStream is not supported in this browser.');
      }

      // Note: We can combine video and audio tracks if an audio track exists
      // We will check and mix audio track in the React component during engine setup.
      // For safety and compatibility, we record the canvas video stream directly.
      const options = { mimeType: 'video/webm;codecs=vp9' };
      
      try {
        this.mediaRecorder = new MediaRecorder(canvasStream, options);
      } catch (e) {
        // Fallback to standard webm if vp9 not supported (e.g. Safari/mobile)
        this.mediaRecorder = new MediaRecorder(canvasStream, { mimeType: 'video/webm' });
      }

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          this.recordedChunks.push(event.data);
        }
      };

      this.mediaRecorder.start();
      this.isRecording = true;
      console.log('Gameplay recording started.');
    } catch (error) {
      console.error('Failed to start gameplay recording:', error);
      throw error;
    }
  }

  public stop(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.isRecording || !this.mediaRecorder) {
        reject('Not currently recording.');
        return;
      }

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
        this.isRecording = false;
        this.mediaRecorder = null;
        console.log('Gameplay recording stopped. Video size:', blob.size, 'bytes');
        resolve(blob);
      };

      this.mediaRecorder.stop();
    });
  }

  public download(blob: Blob, filename = 'gesture-ninja-gameplay.webm') {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    
    // Clean up
    setTimeout(() => {
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    }, 100);
  }
}

export const screenRecorder = new ScreenRecorder();
export default screenRecorder;
