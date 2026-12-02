const app = document.querySelector('#app');
const modal = document.querySelector('#modal-auth');
const formAuth = document.querySelector('#form-auth');
const tituloAuth = document.querySelector('#titulo-auth');
const linhaNome = document.querySelector('#linha-nome');
const mensagemAuth = document.querySelector('#mensagem-auth');
let modoCadastro = false;

function token() {
  return localStorage.getItem('ead_token');
}

function headers(json = false) {
  const resultado = {};
  if (token()) resultado.Authorization = `Bearer ${token()}`;
  if (json) resultado['Content-Type'] = 'application/json';
  return resultado;
}

async function api(url, options = {}) {
  const resposta = await fetch(url, options);
  let dados = {};
  if (resposta.status !== 204) dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.error || 'Erro na requisição.');
  return dados;
}

async function usuarioAtual() {
  if (!token()) return null;
  try {
    return (await api('/api/auth/me', { headers: headers() })).usuario;
  } catch {
    localStorage.removeItem('ead_token');
    localStorage.removeItem('ead_usuario');
    return null;
  }
}

function atualizarNavegacao(usuario) {
  document.querySelector('#entrar').classList.toggle('hidden', Boolean(usuario));
  document.querySelector('#cadastro').classList.toggle('hidden', Boolean(usuario));
  document.querySelector('#sair').classList.toggle('hidden', !usuario);
  document.querySelector('#link-aluno').classList.toggle('hidden', !usuario || usuario.papel !== 'ALUNO');
  document.querySelector('#link-professor').classList.toggle('hidden', !usuario || !['PROFESSOR', 'ADMIN'].includes(usuario.papel));
  document.querySelector('#link-admin').classList.toggle('hidden', !usuario || usuario.papel !== 'ADMIN');
}

function abrirAuth(cadastro) {
  modoCadastro = cadastro;
  tituloAuth.textContent = cadastro ? 'Cadastrar conta' : 'Entrar';
  linhaNome.classList.toggle('hidden', !cadastro);
  mensagemAuth.textContent = '';
  modal.showModal();
}

document.querySelector('#entrar').addEventListener('click', () => abrirAuth(false));
document.querySelector('#cadastro').addEventListener('click', () => abrirAuth(true));
document.querySelector('#fechar-auth').addEventListener('click', () => modal.close());
document.querySelector('#sair').addEventListener('click', () => {
  localStorage.removeItem('ead_token');
  localStorage.removeItem('ead_usuario');
  atualizarNavegacao(null);
  location.hash = '#/';
  navegar();
});

formAuth.addEventListener('submit', async (event) => {
  event.preventDefault();
  const dados = Object.fromEntries(new FormData(formAuth));
  try {
    if (modoCadastro) {
      await api('/api/auth/register', {
        method: 'POST',
        headers: headers(true),
        body: JSON.stringify(dados)
      });
      modoCadastro = false;
      tituloAuth.textContent = 'Conta criada. Entre agora.';
      linhaNome.classList.add('hidden');
      mensagemAuth.textContent = 'Cadastro realizado.';
    } else {
      const resultado = await api('/api/auth/login', {
        method: 'POST',
        headers: headers(true),
        body: JSON.stringify(dados)
      });
      localStorage.setItem('ead_token', resultado.token);
      localStorage.setItem('ead_usuario', JSON.stringify(resultado.usuario));
      modal.close();
      atualizarNavegacao(resultado.usuario);
      location.hash = resultado.usuario.papel === 'ADMIN' ? '#/admin' :
        resultado.usuario.papel === 'PROFESSOR' ? '#/professor' : '#/aluno';
      navegar();
    }
  } catch (error) {
    mensagemAuth.textContent = error.message;
  }
});

async function paginaInicial() {
  app.innerHTML = `<section class="hero"><div><p class="eyebrow">Ensino a distância</p>
    <h1>Organize seus estudos e acompanhe sua evolução.</h1>
    <p>Conheça os cursos disponíveis e matricule-se com sua conta de aluno.</p></div></section>
    <section class="section"><h2>Cursos publicados</h2><div id="lista-cursos" class="grid"></div></section>`;
  try {
    const dados = await api('/api/courses');
    const lista = document.querySelector('#lista-cursos');
    if (!dados.cursos.length) {
      lista.innerHTML = '<p>Nenhum curso publicado no banco de dados.</p>';
      return;
    }
    lista.innerHTML = dados.cursos.map((curso) => `
      <article class="card">
        <h3>${esc(curso.titulo)}</h3>
        <p>${esc(curso.descricao || 'Sem descrição.')}</p>
        <small>Professor: ${esc(curso.professor)}</small>
        <a class="button" href="#/curso/${curso.id}">Ver detalhes</a>
      </article>`).join('');
  } catch (error) {
    document.querySelector('#lista-cursos').innerHTML = `<p>${esc(error.message)}</p>`;
  }
}

async function paginaCurso(id) {
  app.innerHTML = '<section class="section"><p>Carregando curso...</p></section>';
  try {
    const dados = await api(`/api/courses/${id}`);
    const curso = dados.curso;
    app.innerHTML = `<section class="section">
      <a href="#/cursos">← Voltar</a>
      <h1>${esc(curso.titulo)}</h1><p>${esc(curso.descricao || '')}</p>
      <div id="conteudo-curso"></div>
      <button id="matricular" class="primary">Matricular-me</button>
      <p id="mensagem-curso"></p>
    </section>`;
    document.querySelector('#conteudo-curso').innerHTML = curso.modulos.length
      ? curso.modulos.map((modulo) => `<article class="card">
          <h3>${esc(modulo.titulo)}</h3>
          ${(modulo.aulas || []).map((aula) => `<p>${esc(aula.titulo)} - ${esc(aula.descricao || '')}</p>`).join('')}
        </article>`).join('')
      : '<p>Este curso ainda não possui módulos publicados.</p>';
    document.querySelector('#matricular').addEventListener('click', async () => {
      try {
        await api('/api/enrollments', {
          method: 'POST',
          headers: headers(true),
          body: JSON.stringify({ curso_id: id })
        });
        document.querySelector('#mensagem-curso').textContent = 'Matrícula realizada.';
      } catch (error) {
        document.querySelector('#mensagem-curso').textContent = error.message;
      }
    });
  } catch (error) {
    app.innerHTML = `<section class="section"><p>${esc(error.message)}</p></section>`;
  }
}

async function paginaAluno() {
  const usuario = await usuarioAtual();
  if (!usuario) return requireLogin();
  app.innerHTML = '<section class="section"><h1>Minha área</h1><p>Carregando matrículas...</p><div id="matriculas" class="grid"></div></section>';
  try {
    const dados = await api('/api/enrollments/me', { headers: headers() });
    const lista = document.querySelector('#matriculas');
    lista.innerHTML = dados.matriculas.length ? dados.matriculas.map((matricula) => `
      <article class="card">
        <h3>${esc(matricula.titulo)}</h3>
        <p>Status: ${esc(matricula.status)}</p>
        <button class="ver-progresso primary" data-curso="${matricula.curso_id}" data-matricula="${matricula.id}">Consultar progresso</button>
        <p class="resultado-progresso"></p>
      </article>`).join('') : '<p>Você ainda não possui matrículas.</p>';
    lista.querySelectorAll('.ver-progresso').forEach((botao) => botao.addEventListener('click', async () => {
      const card = botao.closest('.card');
      try {
        const progresso = await api(`/api/progress/me/${botao.dataset.curso}`, { headers: headers() });
        card.querySelector('.resultado-progresso').textContent =
          `${progresso.aulas_concluidas}/${progresso.aulas_totais} aulas concluídas (${progresso.percentual}%)`;
      } catch (error) {
        card.querySelector('.resultado-progresso').textContent = error.message;
      }
    }));
  } catch (error) {
    app.innerHTML = `<section class="section"><p>${esc(error.message)}</p></section>`;
  }
}

async function paginaProfessor() {
  const usuario = await usuarioAtual();
  if (!usuario || !['PROFESSOR', 'ADMIN'].includes(usuario.papel)) return requireLogin();
  app.innerHTML = `<section class="section">
    <h1>Área do professor</h1>
    <form id="form-curso" class="panel">
      <h2>Cadastrar curso</h2>
      <label>Título<input name="titulo" required></label>
      <label>Descrição<textarea name="descricao"></textarea></label>
      <label>Preço<input name="preco" type="number" min="0" step="0.01" value="0"></label>
      <label><input name="publicado" type="checkbox"> Publicado</label>
      <button class="primary" type="submit">Criar curso</button>
      <p id="resultado-curso"></p>
    </form>
    <form id="form-modulo" class="panel">
      <h2>Criar módulo</h2>
      <label>ID do curso<input name="curso_id" required></label>
      <label>Título<input name="titulo" required></label>
      <label>Ordem<input name="ordem" type="number" min="1" required></label>
      <button class="primary" type="submit">Criar módulo</button>
      <p id="resultado-modulo"></p>
    </form>
    <form id="form-aula" class="panel">
      <h2>Criar aula</h2>
      <label>ID do curso<input name="curso_id" required></label>
      <label>ID do módulo<input name="modulo_id" required></label>
      <label>Título<input name="titulo" required></label>
      <label>Descrição<textarea name="descricao"></textarea></label>
      <label>Ordem<input name="ordem" type="number" min="1" required></label>
      <label>URL do vídeo<input name="video_url" type="url"></label>
      <label>URL do material<input name="material_url" type="url"></label>
      <button class="primary" type="submit">Criar aula</button>
      <p id="resultado-aula"></p>
    </form>
  </section>`;
  const form = document.querySelector('#form-curso');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const dados = Object.fromEntries(new FormData(form));
    dados.preco = Number(dados.preco || 0);
    dados.publicado = dados.publicado === 'on';
    try {
      const resultado = await api('/api/courses', {
        method: 'POST', headers: headers(true), body: JSON.stringify(dados)
      });
      document.querySelector('#resultado-curso').textContent = `Curso criado: ${resultado.curso.titulo}`;
      form.reset();
    } catch (error) {
      document.querySelector('#resultado-curso').textContent = error.message;
    }
  });

  vincularFormProfessor('form-modulo', async (dados) => {
    const cursoId = dados.curso_id;
    delete dados.curso_id;
    dados.ordem = Number(dados.ordem);
    return api(`/api/courses/${cursoId}/modulos`, {
      method: 'POST', headers: headers(true), body: JSON.stringify(dados)
    });
  }, 'resultado-modulo', 'Módulo criado.');

  vincularFormProfessor('form-aula', async (dados) => {
    const cursoId = dados.curso_id;
    const moduloId = dados.modulo_id;
    delete dados.curso_id;
    delete dados.modulo_id;
    dados.ordem = Number(dados.ordem);
    dados.duracao_segundos = Number(dados.duracao_segundos || 0);
    return api(`/api/courses/${cursoId}/modulos/${moduloId}/aulas`, {
      method: 'POST', headers: headers(true), body: JSON.stringify(dados)
    });
  }, 'resultado-aula', 'Aula criada.');
}

function vincularFormProfessor(idFormulario, requisicao, idResultado, mensagemSucesso) {
  const formulario = document.querySelector(`#${idFormulario}`);
  formulario.addEventListener('submit', async (event) => {
    event.preventDefault();
    const dados = Object.fromEntries(new FormData(formulario));
    try {
      await requisicao(dados);
      document.querySelector(`#${idResultado}`).textContent = mensagemSucesso;
    } catch (error) {
      document.querySelector(`#${idResultado}`).textContent = error.message;
    }
  });
}

async function paginaAdmin() {
  const usuario = await usuarioAtual();
  if (!usuario || usuario.papel !== 'ADMIN') return requireLogin();
  app.innerHTML = '<section class="section"><h1>Administração</h1><div id="usuarios" class="grid"></div></section>';
  try {
    const dados = await api('/api/users', { headers: headers() });
    document.querySelector('#usuarios').innerHTML = dados.usuarios.map((item) => `
      <article class="card"><h3>${esc(item.nome)}</h3><p>${esc(item.email)}</p>
        <select class="papel-usuario" data-id="${item.id}">
          ${['ALUNO', 'PROFESSOR', 'ADMIN'].map((papel) =>
            `<option value="${papel}" ${item.papel === papel ? 'selected' : ''}>${papel}</option>`
          ).join('')}
        </select>
      </article>`
    ).join('');
    document.querySelectorAll('.papel-usuario').forEach((select) => {
      select.addEventListener('change', async () => {
        try {
          await api(`/api/users/${select.dataset.id}/papel`, {
            method: 'PATCH', headers: headers(true), body: JSON.stringify({ papel: select.value })
          });
        } catch (error) {
          alert(error.message);
        }
      });
    });
  } catch (error) {
    app.innerHTML = `<section class="section"><p>${esc(error.message)}</p></section>`;
  }
}

function requireLogin() {
  app.innerHTML = '<section class="section"><h1>Acesso restrito</h1><p>Entre com uma conta autorizada.</p></section>';
  abrirAuth(false);
}

function esc(valor) {
  const elemento = document.createElement('div');
  elemento.textContent = String(valor);
  return elemento.innerHTML;
}

async function navegar() {
  const hash = location.hash || '#/';
  if (hash === '#/' || hash === '#/cursos') paginaInicial();
  else if (hash.startsWith('#/curso/')) paginaCurso(hash.split('/')[2]);
  else if (hash === '#/aluno') paginaAluno();
  else if (hash === '#/professor') paginaProfessor();
  else if (hash === '#/admin') paginaAdmin();
  else paginaInicial();
  atualizarNavegacao(await usuarioAtual());
}

window.addEventListener('hashchange', navegar);
navegar();
