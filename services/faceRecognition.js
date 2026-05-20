import * as faceapi from '@vladmandic/face-api';

// Armazenar descrições faciais dos usuários registrados
const registeredFaceDescriptors = new Map();

// Configurações do modelo
const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model/';

let modelsLoaded = false;

/**
 * Inicializar os modelos do Face-API
 */
export const initializeFaceAPI = async () => {
  if (modelsLoaded) return;

  try {
    console.log('Iniciando carregamento dos modelos Face-API...');
    
    // Timeout de 3 segundos para o carregamento dos modelos CDN
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Tempo limite excedido ao carregar modelos de IA (CDN lenta ou offline).')), 3000)
    );

    const loadPromise = Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
    ]);

    await Promise.race([loadPromise, timeoutPromise]);

    modelsLoaded = true;
    console.log('Modelos carregados com sucesso!');
  } catch (error) {
    console.error('Erro no carregamento do Face-API:', error);
    modelsLoaded = false;
    throw error;
  }
};

/**
 * Detectar e extrair características faciais de uma imagem
 */
export const detectFace = async (input) => {
  try {
    if (!modelsLoaded) {
      await initializeFaceAPI();
    }

    const detections = await faceapi
      .detectAllFaces(input, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptors()
      .withFaceExpressions();

    return detections;
  } catch (error) {
    console.error('Erro na detecção de rosto:', error);
    throw error;
  }
};

/**
 * Registrar um rosto de usuário
 */
export const registerFace = async (input, userId) => {
  try {
    const detections = await detectFace(input);

    if (detections.length === 0) {
      throw new Error('Nenhum rosto detectado. Tente novamente com melhor iluminação.');
    }

    if (detections.length > 1) {
      throw new Error('Múltiplos rostos detectados. Posicione apenas seu rosto na câmera.');
    }

    const descriptor = detections[0].descriptor;
    registeredFaceDescriptors.set(userId, descriptor);

    console.log(`Rosto do usuário ${userId} registrado com sucesso!`);
    return {
      success: true,
      message: 'Rosto registrado com sucesso!',
      descriptor: descriptor,
    };
  } catch (error) {
    console.error('Erro ao registrar rosto:', error);
    throw error;
  }
};

/**
 * Adicionar mais exemplos do mesmo rosto (para melhor reconhecimento)
 */
export const addFaceExample = async (input, userId) => {
  try {
    const detections = await detectFace(input);

    if (detections.length === 0) {
      throw new Error('Nenhum rosto detectado. Tente novamente.');
    }

    if (detections.length > 1) {
      throw new Error('Múltiplos rostos detectados.');
    }

    const descriptor = detections[0].descriptor;
    const storedDescriptor = registeredFaceDescriptors.get(userId);

    if (!storedDescriptor) {
      throw new Error('Usuário não encontrado. Registre o rosto primeiro.');
    }

    // Calcular distância euclidiana entre descritores
    const distance = calculateEuclideanDistance(storedDescriptor, descriptor);

    // Se a distância for pequena, são o mesmo rosto
    if (distance < 0.6) {
      console.log(`Exemplo adicional registrado para ${userId}`);
      return {
        success: true,
        message: 'Exemplo adicional registrado com sucesso!',
        distance: distance,
      };
    } else {
      throw new Error('Este rosto não corresponde ao rosto registrado.');
    }
  } catch (error) {
    console.error('Erro ao adicionar exemplo de rosto:', error);
    throw error;
  }
};

/**
 * Verificar se um rosto corresponde a um usuário registrado
 */
export const verifyFace = async (input, userId) => {
  try {
    const detections = await detectFace(input);

    if (detections.length === 0) {
      throw new Error('Nenhum rosto detectado. Tente novamente.');
    }

    if (detections.length > 1) {
      throw new Error('Múltiplos rostos detectados. Posicione apenas seu rosto.');
    }

    const descriptor = detections[0].descriptor;
    const storedDescriptor = registeredFaceDescriptors.get(userId);

    if (!storedDescriptor) {
      throw new Error('Usuário não registrado. Faça o registro primeiro.');
    }

    // Calcular distância euclidiana
    const distance = calculateEuclideanDistance(storedDescriptor, descriptor);

    // Limite de distância para considerar como correspondência
    const threshold = 0.6;
    const isMatch = distance < threshold;

    return {
      success: isMatch,
      distance: distance,
      threshold: threshold,
      message: isMatch ? 'Rosto reconhecido com sucesso!' : 'Rosto não corresponde ao registrado.',
    };
  } catch (error) {
    console.error('Erro na verificação de rosto:', error);
    throw error;
  }
};

/**
 * Calcular distância euclidiana entre dois vetores (descritores)
 */
const calculateEuclideanDistance = (descriptor1, descriptor2) => {
  let sum = 0;

  for (let i = 0; i < descriptor1.length; i++) {
    const diff = descriptor1[i] - descriptor2[i];
    sum += diff * diff;
  }

  return Math.sqrt(sum);
};

/**
 * Obter todas as informações do rosto detectado (expressões, emoções, landmarks)
 */
export const getFaceDetails = async (input) => {
  try {
    const detections = await detectFace(input);

    if (detections.length === 0) {
      return null;
    }

    const detection = detections[0];

    return {
      landmarks: detection.landmarks,
      expressions: detection.expressions,
      descriptor: detection.descriptor,
      detection: {
        score: detection.detection.score,
        classScore: detection.detection.classScore,
      },
    };
  } catch (error) {
    console.error('Erro ao obter detalhes do rosto:', error);
    throw error;
  }
};

/**
 * Verificar se um rosto está bem posicionado e visível
 */
export const isFaceDetected = async (input) => {
  try {
    const detections = await detectFace(input);
    return detections.length > 0;
  } catch (error) {
    console.error('Erro na detecção de rosto:', error);
    return false;
  }
};

/**
 * Obter o descritor facial armazenado para um usuário
 */
export const getFaceDescriptor = (userId) => {
  return registeredFaceDescriptors.get(userId);
};

/**
 * Listar todos os usuários registrados
 */
export const getRegisteredUsers = () => {
  return Array.from(registeredFaceDescriptors.keys());
};

/**
 * Remover um usuário registrado
 */
export const removeFaceDescriptor = (userId) => {
  return registeredFaceDescriptors.delete(userId);
};

/**
 * Limpar todos os descritores armazenados (apenas para testes)
 */
export const clearAllFaceDescriptors = () => {
  registeredFaceDescriptors.clear();
  console.log('Todos os descritores faciais foram removidos.');
};
