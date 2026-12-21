/* RUMI 32.0 — expressive avatar studio and interactive concert rehearsal. */
(()=>{
  const $=s=>document.querySelector(s);
  function mount(){
    const main=$('main');if(!main||$('#r32Studio'))return;
    const section=document.createElement('section');
    section.id='r32Studio';section.className='r32-studio';
    section.innerHTML=`
      <div class="section-head"><div><span class="eyebrow">RUMI 32 · EXPRESS & PERFORM</span><h2>Studio emocji i koncertu</h2></div><span class="level-pill">GESTY · MIMIKA · SCENA</span></div>
      <div class="r32-layout">
        <article class="r32-panel"><span class="r32-emoji">💜</span><h3>Jak czuje się Rumi?</h3><p>Wybierz nastrój i zobacz reakcję awatara.</p>
          <div class="r32-buttons">
            <button data-mood="happy" data-action="wave" data-text="I'm so happy to see you! 💜">😊 Radosna</button>
            <button data-mood="curious" data-action="listen" data-text="Hmm… tell me more! 👀">🤔 Ciekawa</button>
            <button data-mood="surprised" data-action="jump" data-text="Wow! What a surprise! ✨">😲 Zaskoczona</button>
            <button data-mood="proud" data-action="pose" data-text="You are a superstar! 🌟">🌟 Dumna</button>
          </div>
        </article>
        <article class="r32-panel r32-concert"><span class="r32-emoji">🎤</span><h3>Próba przed koncertem</h3><p>Przećwicz trzy krótkie zdania, a potem rozpocznij występ.</p>
          <div class="r32-phrases">
            <button data-phrase="I am ready to shine!">1. I am ready to shine!</button>
            <button data-phrase="Let's dance together!">2. Let's dance together!</button>
            <button data-phrase="Welcome to our show!">3. Welcome to our show!</button>
          </div>
          <div class="r32-buttons"><button class="r32-stage" id="r32Stage">✨ Wejdź na scenę</button><button id="r32Finish" disabled>Odbierz 10 XP ⭐</button></div>
          <p id="r32Status" class="r32-status" aria-live="polite">Odsłuchaj i powtórz wszystkie trzy zdania.</p>
        </article>
      </div>`;
    const progress=$('.progress-card');
    if(progress?.parentNode)progress.parentNode.insertBefore(section,progress);else main.append(section);
    section.querySelectorAll('[data-mood]').forEach(b=>b.addEventListener('click',()=>{
      window.dispatchEvent(new CustomEvent('rumi-action',{detail:{action:b.dataset.action,mood:b.dataset.mood,text:b.dataset.text}}));
    }));
    let practiced=new Set(),finished=false;
    section.querySelectorAll('[data-phrase]').forEach(b=>b.addEventListener('click',()=>{
      const phrase=b.dataset.phrase;practiced.add(phrase);
      if(typeof speak==='function')speak(phrase);
      window.dispatchEvent(new CustomEvent('rumi-action',{detail:{action:'talk',mood:'happy',text:phrase}}));
      b.classList.add('done');
      $('#r32Status').textContent='Świetnie! Przećwiczone zdania: '+practiced.size+'/3.';
      if(practiced.size===3)$('#r32Finish').disabled=false;
    }));
    $('#r32Stage').addEventListener('click',()=>{
      window.dispatchEvent(new CustomEvent('rumi-action',{detail:{action:'concert',mood:'proud',text:'Welcome to the Rumi concert! 🎤'}}));
      setTimeout(()=>window.dispatchEvent(new CustomEvent('rumi-action',{detail:{action:'cheer',mood:'happy',text:'Let's shine together! ✨'}})),500);
      $('#r32Status').textContent='Koncert trwa! Powiedz zdania razem z Rumi.';
    });
    $('#r32Finish').addEventListener('click',()=>{
      if(finished)return;finished=true;
      data.xp=(data.xp||0)+10;data.stars=(data.stars||0)+2;
      data.days=data.days||[];const today=new Date().toISOString().slice(0,10);if(!data.days.includes(today))data.days.push(today);
      save();$('#r32Finish').disabled=true;$('#r32Status').textContent='Wspaniały występ! +10 XP i 2 gwiazdki. 🌟';
      window.dispatchEvent(new CustomEvent('rumi-action',{detail:{action:'celebrate',mood:'proud',text:'You are a concert superstar! 💜'}}));
    });
  }
  mount();
  window.RUMI32={mount};
})();