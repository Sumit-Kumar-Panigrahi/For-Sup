import { MEDIA, PLACEHOLDER_PATHS } from '../config/media';

/**
 * Approved story content — seven Hindi chapters.
 * -----------------------------------------------------------
 * Titles, paragraphs, punctuation and line breaks are preserved exactly as
 * supplied. Do not shorten, paraphrase, rewrite, or add lines here.
 *
 * Photographs: every chapter currently uses a clearly-labelled placeholder
 * from public/media/placeholders/. Replace the paths below (or overwrite the
 * files) once the original photographs are ready.
 */

export interface StoryChapter {
  id: string;
  number: string;
  title: string;
  paragraphs: string[];
  photoSrc: string;
  photoAlt: string;
  isPhotoPlaceholder: boolean;
  photoGuide: string;
  audioSrc: string;
}

export const STORY_META = {
  eyebrow: 'The Story',
  heading: 'Seven Chapters',
  voiceLabel: 'Hindi narration · hi-IN-MadhurNeural',
  voiceNote: 'Fixed-voice narration generated for each chapter. It starts only when you press play.',
  photoFolder: PLACEHOLDER_PATHS.storyPhotos,
} as const;

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'chapter-01',
    number: '01',
    title: 'कुछ कहानियाँ तारीख़ों से नहीं, एहसासों से शुरू होती हैं...',
    paragraphs: [
      'कहते हैं, हर इंसान अपने साथ एक अलग कहानी लेकर आता है...',
      'किसी की कहानी में ढेर सारे सपने होते हैं, किसी में अनगिनत रंग...',
      'और कुछ लोग ऐसे होते हैं, जिनके आने से दूसरों की कहानियों में भी खूबसूरत रंग भरने लगते हैं।',
      'तारीख़ थी 18 जनवरी, 2007...',
      'जब इस दुनिया में एक नन्ही-सी परी ने अपनी आँखें खोलीं।',
      'नाम रखा गया — सुप्रिया।',
      'शायद उस दिन किसी ने नहीं सोचा होगा कि ये नन्ही-सी मुस्कान एक दिन कितने लोगों की यादों का इतना प्यारा हिस्सा बन जाएगी।',
      'वक्त अपनी रफ्तार से चलता रहा...',
      'बचपन की शरारतों से लेकर बड़े होते सपनों तक, उसकी कहानी के पन्ने धीरे-धीरे भरते गए।',
      'और फिर... एक दिन उसकी कहानी में एक नया मोड़ आने वाला था।',
      'एक ऐसा मोड़, जिसका नाम था — CodeXTech.',
    ],
    photoSrc: MEDIA.photos.story.ch01,
    photoAlt: 'Placeholder for Chapter 01 — a childhood photograph',
    isPhotoPlaceholder: false,
    photoGuide: 'Childhood photograph',
    audioSrc: MEDIA.audio.narration[0],
  },
  {
    id: 'chapter-02',
    number: '02',
    title: 'कभी-कभी किसी का आना, सिर्फ किसी का आना नहीं होता...',
    paragraphs: [
      'कहते हैं, जब घर में लक्ष्मी के कदम पड़ते हैं, तो सिर्फ दरवाज़े नहीं खुलते... खुशियों के रास्ते भी खुलने लगते हैं।',
      'हमारी कहानी भी कुछ ऐसी ही थी।',
      'CodeXTech नाम की एक छोटी-सी दुनिया थी...',
      'जहाँ सपने थे, कुछ कर दिखाने का जुनून था, और साथ मिलकर आगे बढ़ने की चाह थी।',
      'टीम तो पहले भी थी...',
      'लोग भी थे, ख्वाब भी थे, मेहनत भी थी।',
      'मगर शायद किस्मत ने हमारे लिए एक और खूबसूरत पन्ना बचाकर रखा था।',
      'फिर आई 18 जुलाई...',
      'एक छोटा-सा invitation गया, एक नया साथ जुड़ने की उम्मीद जगी...',
      'और फिर हमारी इस छोटी-सी दुनिया में एक नया नाम जुड़ गया — सुप्रिया।',
      'और सच कहूँ...',
      'उसके आने के बाद ऐसा लगा जैसे हमारी टीम में सिर्फ एक member नहीं जुड़ा...',
      'बल्कि खुशहाली ने भी चुपके से हमारे दरवाज़े पर दस्तक दे दी।',
      'टीम तो पहले भी थी...',
      'मगर तुम्हारे आने पर लगा, जैसे टीम पर लक्ष्मी आ गई।',
      'शायद इसीलिए कुछ लोग सिर्फ साथ नहीं जुड़ते...',
      'वो अपने साथ एक अच्छा दौर भी लेकर आते हैं।',
    ],
    photoSrc: MEDIA.photos.story.ch02,
    photoAlt: 'Placeholder for Chapter 02 — a photograph representing the beginning',
    isPhotoPlaceholder: false,
    photoGuide: 'The beginning of the connection',
    audioSrc: MEDIA.audio.narration[1],
  },
  {
    id: 'chapter-03',
    number: '03',
    title: 'फिर शुरू हुआ यादों का एक सिलसिला...',
    paragraphs: [
      'कुछ लोग ज़िंदगी में अचानक मिलते हैं...',
      'लेकिन धीरे-धीरे उनकी छोटी-छोटी बातें भी यादों का हिस्सा बनने लगती हैं।',
      'कभी एक छोटी-सी बातचीत, कभी बेवजह की हँसी...',
      'कभी कुछ ऐसी बातें, जिनका कोई ख़ास मतलब नहीं होता, फिर भी वो पल ख़ास बन जाते हैं।',
      'पता ही नहीं चलता कि कब एक साधारण-सा दिन किसी ख़ूबसूरत याद में बदल जाता है।',
      'शायद यही ख़ूबसूरती है कुछ लोगों की...',
      'वो बिना कुछ ख़ास किए भी कुछ पल ख़ास बना जाते हैं।',
      'और फिर उन पलों को याद करके चेहरे पर अपने आप मुस्कान आ जाती है।',
    ],
    photoSrc: MEDIA.photos.story.ch03,
    photoAlt: 'Placeholder for Chapter 03 — a photograph of early shared moments',
    isPhotoPlaceholder: false,
    photoGuide: 'Early shared moments',
    audioSrc: MEDIA.audio.narration[2],
  },
  {
    id: 'chapter-04',
    number: '04',
    title: 'कुछ तारीख़ें अपने साथ ख़ास यादें लेकर आती हैं...',
    paragraphs: [
      'फिर आई 23 जुलाई...',
      'एक ऐसा दिन, जो शायद उस वक़्त बाकी दिनों जैसा ही लग रहा था...',
      'लेकिन किसे पता था कि ये तारीख़ आगे चलकर एक ख़ूबसूरत याद बन जाएगी।',
      'तुम्हारा हमारी छोटी-सी दुनिया में आना...',
      'और फिर धीरे-धीरे तुम्हारा इस सफ़र का हिस्सा बन जाना।',
      'सच कहूँ तो, तुम्हारे आने से पहले कहाँ पता था कि हमारी टीम की कहानी में ख़ुशियों का ऐसा एक नया रंग भी जुड़ने वाला है।',
      'कभी-कभी ज़िंदगी कुछ अच्छे लोगों को ऐसे ही मिलवा देती है...',
      'बिना किसी ख़ास वजह के, मगर एक ख़ूबसूरत वजह बनकर।',
      'और आज पीछे मुड़कर देखता हूँ...',
      'तो लगता है, 23 जुलाई सिर्फ़ एक तारीख़ नहीं थी, कहानी का एक नया पन्ना था।',
    ],
    photoSrc: MEDIA.photos.story.ch04,
    photoAlt: 'Placeholder for Chapter 04 — a hackathon photograph',
    isPhotoPlaceholder: false,
    photoGuide: 'Hackathon photograph',
    audioSrc: MEDIA.audio.narration[3],
  },
  {
    id: 'chapter-05',
    number: '05',
    title: 'कुछ बातें बस महसूस की जाती हैं...',
    paragraphs: [
      'पता है...',
      'तुम्हारे बारे में लिखने बैठता हूँ, तो समझ नहीं आता शुरुआत कहाँ से करूँ।',
      'कुछ बातें ऐसी हैं, जिन्हें शब्दों में बाँधना थोड़ा मुश्किल है।',
      'तुम्हारी हँसी, तुम्हारी बातें और तुम्हारा वो अपना-सा अंदाज़...',
      'इन सबके बीच न जाने कितने छोटे-छोटे पल हैं, जो इस सफ़र को ख़ास बनाते हैं।',
      'शायद तुम्हें अंदाज़ा भी नहीं होगा कि कभी-कभी तुम्हारी एक छोटी-सी बात भी किसी का दिन अच्छा बना सकती है।',
      'और शायद यही वजह है कि कुछ लोग कम वक़्त में भी यादों में अपनी एक अलग जगह बना लेते हैं।',
      'कुछ एहसासों को नाम देना ज़रूरी नहीं होता...',
      'उनका ख़ूबसूरत होना ही काफ़ी होता है।',
    ],
    photoSrc: MEDIA.photos.story.ch05,
    photoAlt: 'Placeholder for Chapter 05 — a memory collage photograph',
    isPhotoPlaceholder: false,
    photoGuide: 'Memory collage',
    audioSrc: MEDIA.audio.narration[4],
  },
  {
    id: 'chapter-06',
    number: '06',
    title: 'और एक बात...',
    paragraphs: [
      'कभी-कभी कुछ बातें मन में ही रह जाती हैं...',
      'शायद इसलिए कि हर किसी को बताना आसान नहीं होता।',
      'लेकिन कभी ऐसा लगे कि मन में बहुत कुछ है, तो उसे अकेले संभालने की ज़रूरत नहीं है।',
      'कभी कुछ कहना हो, कुछ बताना हो, या बस मन हल्का करना हो... तो बेझिझक कह देना।',
      'तुम्हारी बातों को समझने की कोशिश हमेशा रहेगी, उन्हें सुनने के लिए भी और तुम्हारा साथ देने के लिए भी।',
      'हालात चाहे जैसे भी हों, मुझे तुम पर, तुम्हारी सोच पर और तुम्हारी काबिलियत पर हमेशा भरोसा रहेगा।',
      'बस कभी ये मत सोचना कि तुम्हें हर चीज़ अकेले ही संभालनी है।',
    ],
    photoSrc: MEDIA.photos.story.ch06,
    photoAlt: 'Placeholder for Chapter 06 — a recent portrait',
    isPhotoPlaceholder: false,
    photoGuide: 'Recent portrait',
    audioSrc: MEDIA.audio.narration[5],
  },
  {
    id: 'chapter-07',
    number: '07',
    title: 'और अब... एक ख़ास दिन',
    paragraphs: [
      'कुछ तारीख़ें कैलेंडर पर सिर्फ़ एक नंबर नहीं होतीं...',
      'उनके साथ जुड़ी होती हैं ढेर सारी ख़ुशियाँ, ढेर सारी उम्मीदें और किसी ख़ास इंसान के होने की ख़ुशी।',
      'और आज की तारीख़ भी उन्हीं में से एक है...',
      '18 जनवरी।',
      'वही दिन, जब इस दुनिया में तुम आई थी।',
      'और आज का दिन सिर्फ़ तुम्हारा है...',
      'तो चलो, अब इस ख़ास दिन को थोड़ा और ख़ास बनाते हैं...',
    ],
    photoSrc: MEDIA.photos.story.ch07,
    photoAlt: 'Placeholder for Chapter 07 — a portrait leading into the birthday reveal',
    isPhotoPlaceholder: false,
    photoGuide: 'Portrait leading into the celebration',
    audioSrc: MEDIA.audio.narration[6],
  },
];
