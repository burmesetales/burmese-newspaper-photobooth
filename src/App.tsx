import { useEffect } from 'react';
import { Booth } from './components/camera/Booth';
import { Editor } from './components/editor/Editor';
import { Landing } from './components/landing/Landing';
import { useHashRoute } from './lib/useHashRoute';
import { useEdition } from './session/useEdition';
import { usePhotoSession } from './session/usePhotoSession';

export default function App() {
  const [route, go] = useHashRoute();
  const session = usePhotoSession(4);
  const editionApi = useEdition();

  // The editor needs a full set of photographs; otherwise send people to the booth.
  const needsPhotos = route === 'editor' && !session.complete;
  useEffect(() => {
    if (needsPhotos) go(session.filled > 0 ? 'booth' : 'home');
  }, [needsPhotos, go, session.filled]);

  useEffect(() => {
    document.title =
      route === 'booth'
        ? 'ဓာတ်ပုံခန်း · The Booth — ပုံရိပ်နေ့စဉ်'
        : route === 'editor'
          ? 'စာစီခန်း · Composing Room — ပုံရိပ်နေ့စဉ်'
          : 'ပုံရိပ်နေ့စဉ် · The Ponyeik Daily Photobooth';
  }, [route]);

  if (route === 'booth') return <Booth session={session} onDone={() => go('editor')} onHome={() => go('home')} />;
  if (route === 'editor' && session.complete)
    return (
      <Editor
        photos={session.photos}
        editionApi={editionApi}
        onBackToBooth={() => go('booth')}
        onNewSession={() => {
          session.reset();
          go('booth');
        }}
      />
    );
  return <Landing onStart={() => go('booth')} />;
}
