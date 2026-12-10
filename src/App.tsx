import { useEffect, useRef, useState } from 'react';
import { Booth } from './components/camera/Booth';
import { Editor } from './components/editor/Editor';
import { Landing } from './components/landing/Landing';
import { PrivacyPolicy } from './components/privacy/PrivacyPolicy';
import { Welcome } from './components/privacy/Welcome';
import { useI18n } from './i18n';
import { type Route, useHashRoute } from './lib/useHashRoute';
import { useEdition } from './session/useEdition';
import { usePhotoSession } from './session/usePhotoSession';

export default function App() {
  const { lang, t } = useI18n();
  const [route, go] = useHashRoute();
  const session = usePhotoSession(4);
  const editionApi = useEdition(lang);
  const { followInterface } = editionApi;
  // The privacy notice greets every visit. Kept in memory, not storage, so it
  // returns on each fresh load and the site stores nothing beyond the language.
  const [welcomed, setWelcomed] = useState(false);
  // Where to return from the policy page.
  const policyFrom = useRef<Route>('home');

  // An untouched page follows the interface language; edited copy never changes.
  useEffect(() => followInterface(lang), [lang, followInterface]);

  // The editor needs a full set of photographs; otherwise send people to the booth.
  const needsPhotos = route === 'editor' && !session.complete;
  useEffect(() => {
    if (needsPhotos) go(session.filled > 0 ? 'booth' : 'home');
  }, [needsPhotos, go, session.filled]);

  useEffect(() => {
    document.title =
      route === 'privacy'
        ? t.meta.titlePrivacy
        : !welcomed
          ? t.meta.titleHome
          : route === 'booth'
            ? t.meta.titleBooth
            : route === 'editor'
              ? t.meta.titleEditor
              : t.meta.titleHome;
  }, [route, t, welcomed]);

  const openPolicy = () => {
    policyFrom.current = route === 'privacy' ? 'home' : route;
    go('privacy');
  };

  let screen;
  let key: string = route;
  if (route === 'privacy')
    screen = <PrivacyPolicy onBack={() => go(policyFrom.current)} onHome={() => go('home')} />;
  else if (!welcomed) {
    key = 'welcome';
    screen = (
      <Welcome
        onContinue={() => {
          setWelcomed(true);
          // Continuing never opens the camera: a deep link to the booth lands on
          // the front page, and the reader opens the booth themselves.
          if (route === 'booth') go('home');
          else window.scrollTo({ top: 0 });
        }}
        onPolicy={openPolicy}
      />
    );
  } else if (route === 'booth') screen = <Booth session={session} onDone={() => go('editor')} onHome={() => go('home')} />;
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
  else screen = <Landing onStart={() => go('booth')} onHome={() => go('home')} onPrivacy={openPolicy} />;

  // Keyed by screen only: a language change never remounts a screen.
  return (
    <div key={key} className="screen-in">
      {screen}
    </div>
  );
}
