const DEEPFACE_API_URL = import.meta.env.VITE_DEEPFACE_API_URL || `http://${window.location.hostname}:5055`;

export const fileToDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error || new Error('Erro ao ler imagem.'));
  reader.readAsDataURL(file);
});

export const canvasToDataUrl = (canvas) => canvas.toDataURL('image/jpeg', 0.92);

export const identifyRunnerPhotos = async ({ references, photos }) => {
  const response = await fetch(`${DEEPFACE_API_URL}/identify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      references,
      photos,
      model_name: 'Facenet512',
      detector_backend: 'opencv',
      threshold: 0.38,
    }),
  });

  const payload = await response.json();

  if (!response.ok || !payload.success) {
    throw new Error(payload.error || 'Erro ao processar reconhecimento facial.');
  }

  return payload.results;
};
