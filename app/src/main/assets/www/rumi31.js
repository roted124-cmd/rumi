/* RUMI 31.0 — dedicated listening, speaking and guided-dialogue practice. */
(()=> {
  const $=s=>document.querySelector(s);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const bank=[
    {en:'Good morning!',pl:'Dzień dobry!',emoji:'🌞'},
    {en:'I like music.',pl:'Lubię muzykę.',emoji:'🎵'},
    {en:'My name is Lily.',pl:'Mam na imię Lily.',emoji:'🌸'},
    {en:'I have a dog.',pl:'Mam psa.',emoji:'🐶'},
    {en:'The sky is blue.',pl:'Niebo jest niebieskie.',emoji:'🌈'},
    {en:'Can I have some water?',pl:'Czy mogę prosić o wodę?',emoji:'💧'},
    {en:'Thank you very much!',pl:'Dziękuję bardzo!',emoji:'💜'},
    {en:'Let’s dance together!',pl:'Zatańczmy razem!',emoji:'💃'}
  ];
  const scenes=[
    {title:'Poznajemy się',emoji:'👋',turns:[
      {rumi:'Hello! What is your name?',pl:'Cześć! Jak masz na imię?',options:[['My name is Mia.','Mam na imię Mia.',1],['I like pizza.','Lubię pizzę.',0],['Good night!','Dobranoc!',0]]},
      {rumi:'Nice to meet you, Mia! How are you?',pl:'Miło cię poznać, Mia! Jak się czujesz?',options:[['I am happy!','Jestem szczęśliwa!',1],['It is a pencil.','To ołówek.',0],['I am seven blue.','Jestem siedem niebieska.',0]]},
      {rumi:'What do you like?',pl:'Co lubisz?',options:[['I like music.','Lubię muzykę.',1],['My name is dog.','Mam na imię pies.',0],['Good morning yesterday.','Dzień dobry wczoraj.',0]]}
    ]},
    {title:'W kawiarni',emoji:'🍓',turns:[
      {rumi:'Hello! What would you like?',pl:'Cześć! Na co masz ochotę?',options:[['I would like juice, please.','Poproszę sok.',1],['I am a window.','Jestem oknem.',0],['Goodbye, teacher.','Do widzenia, nauczycielu.',0]]},
      {rumi:'Here you are. Anything else?',pl:'Proszę bardzo. Czy coś jeszcze?',options:[['An apple, please.','Poproszę jabłko.',1],['I can jump blue.','Umiem skakać niebiesko.',0],['My dog is seven.','Mój pies ma siedem.',0]]},
      {rumi:'Of course! Enjoy your snack!',pl:'Oczywiście! Smacznego!',options:[['Thank you!','Dziękuję!',1],['I am under.','Jestem pod.',0],['See you yesterday.','Do zobaczenia wczoraj.',0]]}
    ]},
    {title:'Przed koncertem',emoji:'🎤',turns:[
      {rumi:'Are you ready to sing?',pl:'Czy jesteś gotowa śpiewać?',options:[['Yes, I am ready!','Tak, jestem gotowa!',1],['I have two noses.','Mam dwa nosy.',0],['It is rainy yesterday.','Wczoraj jest deszczowo.',0]]},
      {rumi:'What is your favourite song?',pl:'Jaka jest twoja ulubiona piosenka?',options:[['I love this song!','Kocham tę piosenkę!',1],['My shoes are hungry.','Moje buty są głodne.',0],['The pencil is singing blue.','Ołówek śpiewa niebiesko.',0]]},
      {rumi:'Let’s have fun on stage!',pl:'Bawmy się dobrze na scenie!',options:[['Let’s dance!','Zatańczmy!',1],['I am a sandwich.','Jestem kanapką.',0],['Good night, morning.','Dobranoc, rano.',0]]}
    ]}
  ];
  function reward(points,label){
    data.xp=(data.xp||0)+points;
    data.stars=(data.stars||0)+Math.max(1,Math.floor(points/5));
    data.days=data.days||[];
    const stamp=new Date().toISOString().slice(0,10);
    if(!data.days.includes(stamp))data.days.push(stamp);
    save();
    avatar('celebrate',label||'Amazing work! ⭐');
  }
  function mount(){
    const main=$('main');if(!main||$('#r31Practice'))return;
    const section=document.createElement('section');
    section.id='r31Practice';section.className='r31-practice';
    section.innerHTML=`
      <div class="section-head"><div><span class="eyebrow">RUMI 31 · LISTEN & SPEAK</span><h2>Scena językowa</h2></div><span class="level-pill">SŁUCHAJ · MÓW · ROZMAWIAJ</span></div>
      <div class="r31-grid">
        <article class="r31-card"><span class="r31-emoji">🎧</span><h3>Detektyw słuchu</h3><p>Posłuchaj zdania po angielsku i wybierz jego znaczenie.</p><button class="primary" id="r31Listen">Zagraj →</button></article>
        <article class="r31-card"><span class="r31-emoji">🎙️</span><h3>Studio wymowy</h3><p>Posłuchaj wzoru, powiedz zdanie i sprawdź rozpoznany tekst, jeśli telefon obsługuje mikrofon.</p><button class="primary" id="r31Speak">Ćwicz wymowę →</button></article>
        <article class="r31-card"><span class="r31-emoji">💬</span><h3>Dialogi z Rumi</h3><p>Przećwicz krótkie rozmowy w kawiarni, na koncercie i podczas poznawania nowych osób.</p><button class="primary" id="r31Dialog">Wybierz scenkę →</button></article>
      </div>`;
    const anchor=$('.progress-card')?.parentNode;
    if(anchor)anchor.insertBefore(section,$('.progress-card'));else main.append(section);
    $('#r31Listen').onclick=listening;
    $('#r31Speak').onclick=pronunciation;
    $('#r31Dialog').onclick=dialogPicker;
  }
  function listening(){
    const item=bank[Math.floor(Math.random()*bank.length)];
    const options=[item,...bank.filter(x=>x!==item).sort(()=>Math.random()-.5).slice(0,3)].sort(()=>Math.random()-.5);
    $('#lessonTag').textContent='LISTENING DETECTIVE';$('#lessonTitle').textContent='Co powiedziała Rumi?';
    $('#lessonBody').innerHTML=`<div class="r31-center"><div class="review-word">${item.emoji}</div><p>Najpierw posłuchaj uważnie. Możesz odsłuchać ponownie.</p><button class="secondary" id="r31Replay">🔊 Odtwórz zdanie</button><div class="r31-options">${options.map((o,i)=>`<button class="r20-option" data-listen="${i}">${esc(o.pl)}</button>`).join('')}</div><p id="r31Feedback" class="feedback" aria-live="polite"></p></div>`;
    $('#r31Replay').onclick=()=>speak(item.en);
    $('#lessonBody').querySelectorAll('[data-listen]').forEach((b,i)=>b.onclick=()=>{
      if($('#r31Feedback').dataset.done)return;
      const ok=options[i]===item;
      $('#r31Feedback').textContent=ok?'Brawo! Rozumiesz zdanie! +10 XP':'Jeszcze raz spróbuj posłuchać. Dasz radę!';
      $('#r31Feedback').style.color=ok?'#65e0bd':'#ff8dc7';
      if(ok){$('#r31Feedback').dataset.done='1';$('#lessonBody').querySelectorAll('[data-listen]').forEach(x=>x.disabled=true);reward(10,'Great listening! 🎧');}
    });
    $('#lessonDialog').showModal();setTimeout(()=>speak(item.en),250);
  }
  function pronunciation(){
    const item=bank[Math.floor(Math.random()*bank.length)];
    $('#lessonTag').textContent='PRONUNCIATION STUDIO';$('#lessonTitle').textContent='Powiedz to po angielsku';
    $('#lessonBody').innerHTML=`<div class="r31-center"><div class="review-word">🎤</div><h3>${esc(item.en)}</h3><p>${esc(item.pl)}</p><button class="secondary" id="r31Model">🔊 Posłuchaj wzoru</button><div class="r31-pron-actions"><button class="primary" id="r31Record">🎙️ Nagraj odpowiedź</button><button class="secondary" id="r31Self">Powiedziałam zdanie</button></div><p id="r31SpeechStatus" class="feedback" aria-live="polite">Nie zapisujemy nagrania. Rozpoznany tekst służy tylko do tej próby.</p><div id="r31Transcript" class="r31-transcript"></div></div>`;
    $('#r31Model').onclick=()=>speak(item.en);
    $('#r31Self').onclick=()=>{reward(5,'Well done! 💜');$('#r31SpeechStatus').textContent='Świetna próba! Ćwiczenie zaliczone.'};
    $('#r31Record').onclick=()=>{
      const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!SR){$('#r31SpeechStatus').textContent='Ta wersja Androida nie udostępnia rozpoznawania mowy. Odtwórz wzór, powtórz zdanie i naciśnij „Powiedziałam zdanie”.';return;}
      const rec=new SR();rec.lang='en-US';rec.interimResults=false;rec.maxAlternatives=1;
      $('#r31SpeechStatus').textContent='Słucham… Powiedz zdanie wyraźnie.';
      rec.onresult=e=>{
        const heard=e.results[0][0].transcript||'';
        $('#r31Transcript').textContent='Usłyszany tekst: '+heard;
        const norm=s=>s.toLowerCase().replace(/[^a-z ]/g,'').replace(/\s+/g,' ').trim();
        const target=norm(item.en),actual=norm(heard);
        const matched=actual===target||actual.includes(target)||target.includes(actual)&&actual.length>Math.max(4,target.length*.65);
        $('#r31SpeechStatus').textContent=matched?'Bardzo dobrze! Zdanie brzmi podobnie do wzoru. +5 XP':'Dziękuję za próbę! Odsłuchaj wzór i spróbuj jeszcze raz.';
        if(matched)reward(5,'Lovely pronunciation! 🎤');
      };
      rec.onerror=()=>$('#r31SpeechStatus').textContent='Nie udało się rozpoznać głosu. Sprawdź zgodę na mikrofon albo użyj samooceny.';
      rec.start();
    };
    $('#lessonDialog').showModal();
  }
  function dialogPicker(){
    $('#lessonTag').textContent='ROLE-PLAY WITH RUMI';$('#lessonTitle').textContent='Wybierz scenkę';
    $('#lessonBody').innerHTML=`<p class="lesson-intro">Wybierz odpowiedź, która najlepiej pasuje do rozmowy. Po każdej odpowiedzi Rumi wyjaśni znaczenie.</p><div class="r31-scenes">${scenes.map((s,i)=>`<button class="r31-scene" data-scene="${i}"><span>${s.emoji}</span><b>${esc(s.title)}</b><small>${s.turns.length} krótkie kwestie</small></button>`).join('')}</div>`;
    $('#lessonBody').querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>playScene(Number(b.dataset.scene)));
    $('#lessonDialog').showModal();
  }
  function playScene(index){
    const scene=scenes[index];let turn=0,score=0;
    const draw=()=>{
      if(turn>=scene.turns.length){
        $('#lessonBody').innerHTML=`<div class="r31-center"><div class="review-word">🌟</div><h3>Dialog ukończony!</h3><p>Poprawne odpowiedzi: ${score}/${scene.turns.length}</p><p>Świetnie ćwiczysz prawdziwe rozmowy po angielsku.</p><button class="primary" id="r31Finish">Odbierz nagrodę</button></div>`;
        $('#r31Finish').onclick=()=>{reward(score*5+5,'Dialogue superstar! 💬');$('#lessonDialog').close();};return;
      }
      const t=scene.turns[turn];
      $('#lessonBody').innerHTML=`<div class="review-meter"><div style="width:${turn/scene.turns.length*100}%"></div></div><p class="review-counter">${scene.title} · kwestia ${turn+1}/${scene.turns.length}</p><div class="r31-dialogue"><div class="r31-rumi-line"><b>Rumi 💜</b><p>${esc(t.rumi)}</p><small>${esc(t.pl)}</small><button class="secondary" id="r31Say">🔊 Posłuchaj</button></div><h3>Co odpowiesz?</h3><div class="r31-options">${t.options.map((o,i)=>`<button class="r20-option" data-dialog="${i}">${esc(o[0])}<small>${esc(o[1])}</small></button>`).join('')}</div><p id="r31Feedback" class="feedback" aria-live="polite"></p></div>`;
      $('#r31Say').onclick=()=>speak(t.rumi);
      $('#lessonBody').querySelectorAll('[data-dialog]').forEach(b=>b.onclick=()=>{
        if($('#r31Feedback').dataset.done)return;
        const opt=t.options[Number(b.dataset.dialog)],ok=opt[2]===1;
        if(ok)score++;
        $('#r31Feedback').textContent=ok?'Excellent choice! '+opt[1]:'Dobra próba. '+opt[1]+' Posłuchaj i spróbuj w kolejnej kwestii.';
        $('#r31Feedback').style.color=ok?'#65e0bd':'#ff8dc7';
        $('#r31Feedback').dataset.done='1';
        $('#lessonBody').querySelectorAll('[data-dialog]').forEach(x=>x.disabled=true);
        const next=document.createElement('button');next.className='primary';next.textContent=turn===scene.turns.length-1?'Zakończ dialog':'Następna kwestia →';next.onclick=()=>{turn++;draw()};$('#lessonBody').append(next);
        if(ok)speak(opt[0]);
      });
      setTimeout(()=>speak(t.rumi),200);
    };
    draw();
  }
  mount();
  window.RUMI31={listening,pronunciation,dialogPicker};
})();
