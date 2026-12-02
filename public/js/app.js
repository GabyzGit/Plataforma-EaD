const listaCursos = document.querySelector('#lista-cursos');
const modal = document.querySelector('#modal-autenticacao');
const form = document.querySelector('#form-auth');
const tituloAuth = document.querySelector('#titulo-auth');
const mensagemAuth = document.querySelector('#mensagem-auth');
const campoNome = document.querySelector('#nome');
const entrar = document.querySelector('#entrar');
const sair = document.querySelector('#sair');
let modoCadastro = false;

async function carregarCursos() {
  try {
    const resposta = await fetch('/api/courses');
    const dados = await resposta.json();
    listaCursos.innerHTML = '';
    if (!dados.cursos.length) {
      listaCursos.innerHTML = '<p>Nenhum curso publicado no banco de dados.</p>';
      return;
    }
    dados.cursos.forEach((curso) => {
      const card = document.createElement('article');
      card.className = 'card';
      card.innerHTML = `<h3></h3><p></p><small></small>`;
      card.querySelector('h3').textContent = curso.titulo;
      card.querySelector('p').textContent = curso.descricao || 'Sem descrição.';
      card.querySelector('small').textContent = `Professor: ${curso.professor}`;
      listaCursos.appendChild(card);
    });
  } catch (error) {
    listaCursos.innerHTML = '<p>Não foi possível carregar os cursos.</p>';
  }
}

function atualizarSessao() {
  const token = localStorage.getItem('ead_token');
  entrar.classList.toggle('hidden', Boolean(token));
  sair.classList.toggle('hidden', !token);
}

entrar.addEventListener('click', () => {
  modoCadastro = false;
  tituloAuth.textContent = 'Entrar';
  campoNome.parentElement.classList.add('hidden');
  mensagemAuth.textContent = '';
  modal.showModal();
});

document.querySelector('#alternar-auth').addEventListener('click', () => {
  modoCadastro = !modoCadastro;
  tituloAuth.textContent = modoCadastro ? 'Criar conta' : 'Entrar';
  campoNome.parentElement.classList.toggle('hidden', !modoCadastro);
});

document.querySelector('#fechar-auth').addEventListener('click', () => modal.close());

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const dados = Object.fromEntries(new FormData(form));
  dados.papel = 'ALUNO';
  const rota = modoCadastro ? '/api/auth/register' : '/api/auth/login';
  try {
    const resposta = await fetch(rota, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados)
    });
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(resultado.error);
    if (!modoCadastro) {
      localStorage.setItem('ead_token', resultado.token);
      atualizarSessao();
      modal.close();
    } else {
      modoCadastro = false;
      tituloAuth.textContent = 'Conta criada. Agora entre.';
      campoNome.parentElement.classList.add('hidden');
      mensagemAuth.textContent = 'Cadastro realizado. Faça login.';
    }
  } catch (error) {
    mensagemAuth.textContent = error.message;
  }
});

sair.addEventListener('click', () => {
  localStorage.removeItem('ead_token');
  atualizarSessao();
});

atualizarSessao();
carregarCursos();
