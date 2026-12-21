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
      'किसी भी टीम की पहचान सिर्फ उसके नाम से नहीं होती...',
      'पहचान बनती है उन लोगों से, जो एक-दूसरे के साथ मिलकर उस नाम को एक कहानी बना देते हैं।',
      'CodeXTech के भी अपने सपने थे...',
      'कभी नए ideas पर चर्चा, कभी काम को लेकर भाग-दौड़...',
      'कभी छोटी-छोटी बातों पर हँसी, तो कभी किसी मुश्किल को साथ मिलकर सुलझाने की कोशिश।',
      'और इन सबके बीच, सुप्रिया भी इस कहानी का एक अहम हिस्सा बनती गई।',
      'कुछ पल ऐसे थे जिन्हें तस्वीरों में कैद कर लिया गया...',
      'और कुछ ऐसे, जिन्हें बस यादों ने संभालकर रखा।',
      'शायद यही तो खूबसूरती है किसी सफर की...',
      'मंज़िल से ज्यादा, रास्ते में मिलने वाले लोग याद रह जाते हैं।',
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
    title: 'कुछ तारीख़ें कैलेंडर पर नहीं, दिल में दर्ज होती हैं...',
    paragraphs: [
      'और फिर आया 10 अक्टूबर...',
      'एक नई जगह, नए चेहरे और एक नया अनुभव...',
      'पहली बार किसी hackathon का हिस्सा बनने का वो एहसास ही कुछ अलग था।',
      'किसी को जीतने की जल्दी थी, किसी को अपने ideas को सच करने की...',
      'तो किसी के मन में बस यही सवाल था कि आखिर आगे होगा क्या?',
      'कभी laptop की screen पर नज़रें टिक जातीं...',
      'तो कभी छोटी-सी कामयाबी पर चेहरे खिल उठते।',
      'वो कुछ घंटे, वो छोटी-छोटी बातें और साथ बिताए हुए वो पल...',
      'शायद उस वक्त हमें अंदाज़ा भी नहीं था कि एक दिन यही तस्वीरें देखकर हम कितना मुस्कुराएँगे।',
      'कुछ सफर अपनी मंज़िल के लिए याद रहते हैं...',
      'और कुछ उन खूबसूरत पलों के लिए, जो सफर में मिल जाते हैं।',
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
    title: 'तस्वीरों में कैद कुछ अनकही बातें...',
    paragraphs: [
      'वक्त के साथ कितने ही दिन गुजर गए...',
      'कितनी ही बातें हुईं, कितनी ही मुलाकातें हुईं...',
      'कुछ तस्वीरें बन गईं, कुछ videos में कैद हो गया...',
      'और कुछ लम्हे ऐसे भी रहे, जिन्हें शायद camera की जरूरत ही नहीं पड़ी।',
      'कभी किसी बात पर हँसी आई...',
      'कभी किसी छोटी-सी बात ने पूरा दिन बना दिया...',
      'और कभी बिना किसी खास वजह के भी कोई पल यादगार बन गया।',
      'आज जब इन तस्वीरों को एक साथ देखते हैं...',
      'तो एहसास होता है कि खूबसूरत यादें हमेशा किसी बड़े मौके की मोहताज नहीं होतीं।',
      'कभी-कभी एक छोटी-सी तस्वीर भी अपने अंदर पूरी कहानी समेटे होती है।',
      'और तुम्हारी कहानी में ऐसे न जाने कितने पन्ने हैं...',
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
    title: 'कुछ सफर आगे भी खूबसूरत बने रहें...',
    paragraphs: [
      'हर गुजरता साल अपने साथ कुछ नई कहानियाँ लेकर आता है...',
      'कुछ नए सपने, कुछ नई मंज़िलें और कुछ ऐसे मौके, जो जिंदगी को और खूबसूरत बना देते हैं।',
      'दुआ है कि आने वाला हर दिन नई उम्मीद लेकर आए...',
      'हर कोशिश को एक नई उड़ान मिले...',
      'और जिंदगी का हर अगला पन्ना, पिछले पन्ने से भी ज्यादा खूबसूरत हो।',
      'क्योंकि अभी तो बहुत कुछ बाकी है...',
      'बहुत-सी कहानियाँ लिखी जानी बाकी हैं।',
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
    title: 'और अब... एक खास दिन',
    paragraphs: [
      'कुछ तारीख़ें बस गुजरती नहीं...',
      'अपने साथ ढेर सारी खुशियाँ लेकर आती हैं।',
      'और आज की तारीख़ भी उन्हीं में से एक है...',
      'तो चलिए, अब इस कहानी को एक खूबसूरत जश्न में बदलते हैं...',
    ],
    photoSrc: MEDIA.photos.story.ch07,
    photoAlt: 'Placeholder for Chapter 07 — a portrait leading into the birthday reveal',
    isPhotoPlaceholder: false,
    photoGuide: 'Portrait leading into the celebration',
    audioSrc: MEDIA.audio.narration[6],
  },
];
