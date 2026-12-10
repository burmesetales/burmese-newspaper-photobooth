import { useEffect } from 'react';
import { Booth } from './components/camera/Booth';
import { Editor } from './components/editor/Editor';
import { Landing } from './components/landing/Landing';
import { useI18n } from './i18n';
import { useHashRoute } from './lib/useHashRoute';
import { useEdition } from './session/useEdition';
import { usePhotoSession } from './session/usePhotoSession';

export default function App() {
  const { lang, t } = useI18n();
  const [route, go] = useHashRoute();
  const session = usePhotoSession(4);
  const editionApi = useEdition(lang);
  const { followInterface } = editionApi;

  // An untouched page follows the interface language; edited copy never changes.
  useEffect(() => followInterface(lang), [lang, followInterface]);

  // The editor needs a full set of photographs; otherwise send people to the booth.
  const needsPhotos = route === 'editor' && !session.complete;
  useEffect(() => {
    if (needsPhotos) go(session.filled > 0 ? 'booth' : 'home');
  }, [needsPhotos, go, session.filled]);

  useEffect(() => {
    document.title = route === 'booth' ? t.meta.titleBooth : route === 'editor' ? t.meta.titleEditor : t.meta.titleHome;
  }, [route, t]);

  let screen;
  if (route === 'booth') screen = <Booth session={session} onDone={() => go('editor')} onHome={() => go('home')} />;
  else if (route === 'editor' && session.complete)
    screen = (
      <Editor
        photos={session.photos}
        editionApi={editionApi}
        onHome={() => go('home')}
        onBackToBooth={() => go('booth')}
        onNewSession={() => {
          session.reset();
          go('booth');
        }}
      />
    );
  else screen = <Landing onStart={() => go('booth')} onHome={() => go('home')} />;

  // Keyed by route only: a language change never remounts a screen.
  return (
    <div key={route} className="screen-in">
      {screen}
    </div>
  );
}
