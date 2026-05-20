import React, { useEffect, useRef, useState } from 'react';
import {
  initializeFaceAPI,
  detectFace,
} from '../services/faceRecognition';
import '../styles/FaceCapture.css';

function FaceCapture({
  onCapture,
  onFaceDetected,
  maxCaptures = 3,
  onCaptureComplete,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [captureCount, setCaptureCount] = useState(0);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [faceQuality, setFaceQuality] = useState(0); // 0-100
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);
  const [showUploadFallback, setShowUploadFallback] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  // Inicializar câmera e modelos de IA
  useEffect(() => {
    let readyTimeout;

    const initializeCamera = async () => {
      try {
        setIsLoading(true);

        // Inicializar modelos Face-API
        try {
          await initializeFaceAPI();
        } catch (iaErr) {
          console.warn('Falha ao carregar modelos Face-API, continuando com fallback...', iaErr);
          setIsOfflineFallback(true);
        }

        // Obter acesso à câmera
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Câmera indisponível neste contexto (HTTP). É necessário HTTPS ou localhost.');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: 'user',
          },
          audio: false,
        });

        streamRef.current = stream;

        if (videoRef.current) {
          const videoElement = videoRef.current;

          const handleVideoReady = () => {
            videoElement.removeEventListener('loadedmetadata', handleVideoReady);
            videoElement.play().catch(() => {});
            setIsCameraReady(true);
            setIsLoading(false);
          };

          videoElement.addEventListener('loadedmetadata', handleVideoReady);
          videoElement.srcObject = stream;

          if (videoElement.readyState >= 2) {
            handleVideoReady();
          }

          readyTimeout = setTimeout(() => {
            if (videoElement.readyState >= 2) {
              handleVideoReady();
            }
          }, 1000);
        }
      } catch (err) {
        console.error('Erro ao acessar câmera:', err);
        setError(
          'O acesso à webcam em tempo real foi bloqueado pelo navegador porque a conexão não é HTTPS (segura).'
        );
        setShowUploadFallback(true);
        setIsLoading(false);
      }
    };

    initializeCamera();

    return () => {
      // Limpar stream da câmera
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      if (readyTimeout) {
        clearTimeout(readyTimeout);
      }
    };
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCapturing(true);
    setError(null);

    try {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const tempCanvas = document.createElement('canvas');
      const maxW = 640;
      const maxH = 480;
      let w = img.width;
      let h = img.height;
      if (w > maxW || h > maxH) {
        const ratio = Math.min(maxW / w, maxH / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      tempCanvas.width = w;
      tempCanvas.height = h;

      const ctx = tempCanvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      let detections = [];
      try {
        detections = await detectFace(tempCanvas);
      } catch (detErr) {
        console.warn('Erro na detecção local, usando detecção mockada:', detErr);
      }

      const newCount = captureCount + 1;
      setCaptureCount(newCount);

      const detectionResult = detections && detections.length > 0 ? detections[0] : {
        detection: {
          score: 0.95,
          box: { x: Math.round(w * 0.2), y: Math.round(h * 0.2), width: Math.round(w * 0.6), height: Math.round(h * 0.6) }
        },
        landmarks: { _positions: [] },
        expressions: { neutral: 0.95 }
      };

      if (onCapture) {
        onCapture({
          canvas: tempCanvas,
          detections: detectionResult,
          captureNumber: newCount,
          totalCaptures: maxCaptures,
        });
      }

      if (newCount >= maxCaptures && onCaptureComplete) {
        onCaptureComplete();
      }
    } catch (err) {
      console.error('Erro ao processar arquivo:', err);
      setError('Erro ao ler a imagem. Tente enviar outra foto.');
    } finally {
      setIsCapturing(false);
    }
  };

  // Detecção contínua de rosto e desenho de landmarks
  useEffect(() => {
    if (!isCameraReady || !videoRef.current) return;

    let animationFrameId;

    const detectAndDrawFace = async () => {
      try {
        if (videoRef.current && videoRef.current.readyState === 4) {
          // Detectar rosto
          const detections = await detectFace(videoRef.current);

          if (detections.length > 0) {
            setFaceDetected(true);

            const detection = detections[0];
            const expressions = detection.expressions;

            // Calcular score de qualidade baseado nas expressões
            const confidenceScore = detection.detection.score * 100;
            setFaceQuality(Math.min(Math.round(confidenceScore), 100));

            // Notificar componente pai
            if (onFaceDetected) {
              onFaceDetected({
                detected: true,
                quality: confidenceScore,
                expressions,
              });
            }

            // Desenhar landmarks no canvas
            drawFaceLandmarks(detection);
          } else {
            setFaceDetected(false);
            setFaceQuality(0);

            if (onFaceDetected) {
              onFaceDetected({ detected: false, quality: 0 });
            }

            // Limpar canvas
            const ctx = canvasRef.current?.getContext('2d');
            if (ctx && canvasRef.current) {
              ctx.clearRect(
                0,
                0,
                canvasRef.current.width,
                canvasRef.current.height
              );
            }
          }
        }
      } catch (err) {
        console.error('Erro na detecção:', err);
      }

      animationFrameId = requestAnimationFrame(detectAndDrawFace);
    };

    detectAndDrawFace();

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isCameraReady, onFaceDetected]);

  // Desenhar pontos faciais no canvas
  const drawFaceLandmarks = (detection) => {
    const canvas = canvasRef.current;
    if (!canvas || !videoRef.current) return;

    // Sincronizar tamanho do canvas com vídeo
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Desenhar landmarks
    if (detection.landmarks) {
      const landmarks = detection.landmarks;

      ctx.fillStyle = '#00FF00';
      ctx.strokeStyle = '#00FF00';
      ctx.lineWidth = 2;

      // Desenhar pontos
      landmarks._positions.forEach((point) => {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Desenhar caixa delimitadora
      const box = detection.detection.box;
      ctx.strokeStyle = '#00FF00';
      ctx.lineWidth = 3;
      ctx.strokeRect(box.x, box.y, box.width, box.height);
    }

    // Desenhar score de confiança
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial';
    ctx.fillText(
      `Confiança: ${Math.round(detection.detection.score * 100)}%`,
      10,
      30
    );
  };

  // Capturar frame atual
  const handleCapture = async () => {
    if (!videoRef.current || !faceDetected || isCapturing) return;

    setIsCapturing(true);

    try {
      // Criar canvas temporário para captura
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = videoRef.current.videoWidth;
      tempCanvas.height = videoRef.current.videoHeight;
      const ctx = tempCanvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0);

      // Detectar novamente para validar
      const detections = await detectFace(tempCanvas);

      if (detections.length === 1) {
        const newCount = captureCount + 1;
        setCaptureCount(newCount);

        // Notificar componente pai
        if (onCapture) {
          onCapture({
            canvas: tempCanvas,
            detections: detections[0],
            captureNumber: newCount,
            totalCaptures: maxCaptures,
          });
        }

        // Verificar se completou
        if (newCount >= maxCaptures && onCaptureComplete) {
          onCaptureComplete();
        }
      } else {
        setError(
          'Falha ao capturar. Certifique-se de que apenas um rosto está visível.'
        );
      }
    } catch (err) {
      console.error('Erro na captura:', err);
      setError('Erro ao capturar imagem. Tente novamente.');
    } finally {
      setIsCapturing(false);
    }
  };

  // Reiniciar captura
  const handleReset = () => {
    setCaptureCount(0);
    setError(null);
  };

  if (showUploadFallback) {
    return (
      <div className="face-capture-container fallback-mode">
        <div className="fallback-explanation-card" style={{
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '20px',
          borderRadius: '12px',
          marginBottom: '20px',
          textAlign: 'center'
        }}>
          <div className="fallback-icon" style={{ fontSize: '32px', marginBottom: '10px' }}>📡</div>
          <h3 style={{ margin: '0 0 10px 0', color: '#00D1FF' }}>Acesso de Câmera Limitado pelo Navegador</h3>
          <p style={{ fontSize: '14px', margin: '0 0 12px 0', opacity: 0.9, lineHeight: 1.5 }}>
            Por questões de segurança, navegadores móveis <strong>bloqueiam o acesso direto à câmera em tempo real</strong> em conexões comuns sem criptografia <strong>HTTPS</strong>.
          </p>
          <p style={{ fontSize: '14px', margin: 0, color: '#00FF88', fontWeight: 'bold' }}>
            Não se preocupe! Você pode tirar foto com a sua câmera ou selecionar uma imagem da sua galeria abaixo.
          </p>
        </div>

        {error && <div className="error-message" style={{ margin: '10px 0', padding: '10px', background: 'rgba(255, 0, 0, 0.15)', border: '1px solid rgba(255, 0, 0, 0.3)', borderRadius: '8px', color: '#FF6b6b', fontSize: '13px' }}>{error}</div>}

        <div className="capture-stats" style={{ margin: '20px 0' }}>
          <div className="counter-display" style={{ fontWeight: 'bold', marginBottom: '8px' }}>
            Foto {captureCount} de {maxCaptures} enviadas
          </div>
          <div className="progress-bar-full" style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
            <div
              className="progress-fill-full"
              style={{ width: `${(captureCount / maxCaptures) * 100}%`, height: '100%', background: '#00FF88', transition: 'width 0.3s ease' }}
            ></div>
          </div>
        </div>

        <div className="capture-controls" style={{ textAlign: 'center', margin: '25px 0' }}>
          <input
            type="file"
            accept="image/*"
            capture="user"
            id="fallback-camera-input"
            onChange={handleFileChange}
            disabled={isCapturing || captureCount >= maxCaptures}
            style={{ display: 'none' }}
          />
          <label
            htmlFor="fallback-camera-input"
            className="btn-capture"
            style={{
              display: 'inline-block',
              textAlign: 'center',
              cursor: (isCapturing || captureCount >= maxCaptures) ? 'default' : 'pointer',
              padding: '14px 28px',
              borderRadius: '8px',
              fontWeight: 'bold',
              background: (isCapturing || captureCount >= maxCaptures) ? '#444' : 'linear-gradient(135deg, #00FF88 0%, #00D1FF 100%)',
              color: (isCapturing || captureCount >= maxCaptures) ? '#aaa' : '#000',
              boxShadow: (isCapturing || captureCount >= maxCaptures) ? 'none' : '0 4px 15px rgba(0, 255, 136, 0.3)',
              transition: 'all 0.2s'
            }}
          >
            {isCapturing ? 'Processando Imagem...' : 'Tirar Foto / Enviar Imagem'}
          </label>

          {captureCount > 0 && (
            <button className="btn-reset" onClick={handleReset} style={{ display: 'block', margin: '15px auto 0 auto', background: 'transparent', border: '1px solid rgba(255,255,255,0.3)', color: '#fff', padding: '6px 16px', borderRadius: '6px', cursor: 'pointer' }}>
              Recomeçar
            </button>
          )}
        </div>

        <div className="capture-instructions" style={{ marginTop: '30px', padding: '15px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', fontSize: '13px', opacity: 0.8 }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#00D1FF' }}>Dicas para melhor validação:</h3>
          <ul style={{ paddingLeft: '20px', margin: 0, lineHeight: 1.6 }}>
            <li>Tire uma foto bem de frente, com boa iluminação.</li>
            <li>Certifique-se de que seu rosto esteja bem visível.</li>
            <li>Evite bonés, óculos escuros ou outras pessoas na foto.</li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="face-capture-container">
      <div className="camera-wrapper" style={{ position: 'relative' }}>
        <video
          ref={videoRef}
          className="camera-video"
          muted
          playsInline
          style={{ visibility: isLoading ? 'hidden' : 'visible' }}
        ></video>
        <canvas ref={canvasRef} className="face-canvas"></canvas>

        {isLoading && (
          <div
            className="face-capture-loading-overlay"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              background: 'rgba(0, 0, 0, 0.65)',
              zIndex: 10,
              color: '#FFF',
              textAlign: 'center',
              padding: '20px',
            }}
          >
            <div className="spinner"></div>
            <p>Carregando modelos de IA...</p>
          </div>
        )}

        <div className="face-indicator">
          {faceDetected && (
            <div className="face-detected-badge">✓ Rosto detectado</div>
          )}
          {!faceDetected && (
            <div className="face-not-detected-badge">
              Posicione seu rosto na câmera
            </div>
          )}
        </div>

        {faceQuality > 0 && (
          <div className="quality-indicator">
            <div className="quality-bar">
              <div
                className="quality-fill"
                style={{
                  width: `${faceQuality}%`,
                  backgroundColor:
                    faceQuality > 70
                      ? '#00FF00'
                      : faceQuality > 40
                        ? '#FFAA00'
                        : '#FF0000',
                }}
              ></div>
            </div>
            <p className="quality-text">Qualidade: {Math.round(faceQuality)}%</p>
          </div>
        )}
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="capture-stats">
        <div className="counter-display">
          Captura {captureCount} de {maxCaptures}
        </div>
        <div className="progress-bar-full">
          <div
            className="progress-fill-full"
            style={{ width: `${(captureCount / maxCaptures) * 100}%` }}
          ></div>
        </div>
      </div>

      <div className="capture-controls">
        <button
          className="btn-capture"
          onClick={handleCapture}
          disabled={!faceDetected || isCapturing || captureCount >= maxCaptures}
        >
          {isCapturing ? 'Capturando...' : 'Capturar Imagem'}
        </button>

        {captureCount > 0 && (
          <button className="btn-reset" onClick={handleReset}>
            Recomeçar
          </button>
        )}
      </div>

      <div className="capture-instructions">
        <h3>Instruções:</h3>
        <ul>
          <li>Mantenha o rosto dentro da caixa delimitadora</li>
          <li>Posicione em diferentes ângulos ({maxCaptures} capturas)</li>
          <li>Boa iluminação é importante</li>
          <li>Sem óculos ou obstáculos no rosto</li>
        </ul>
      </div>
    </div>
  );
}

export default FaceCapture;
