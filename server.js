// server.js

const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json()); // Permite que o Express leia JSON no corpo da requisição

// --- Dados Iniciais em Memória (Array de Alunos) ---
// Observação: Os dados são recarregados sempre que o servidor é reiniciado.
let alunos = [
  {
    "id": 1,
    "nome": "Maria Silva",
    "cpf": "12345678901",
    "cep": "01234567",
    "uf": "SP",
    "rua": "Av. Central",
    "numero": 123,
    "complemento": "Apto 12"
  },
  {
    "id": 2,
    "nome": "João Pereira",
    "cpf": "11122233344",
    "cep": "87654321",
    "uf": "RJ",
    "rua": "Rua das Flores",
    "numero": 45,
    "complemento": null
  }
];
let nextId = alunos.length > 0 ? Math.max(...alunos.map(a => a.id)) + 1 : 1;

// --- Função de Validação Mínima ---

/**
 * Valida o objeto de aluno. Retorna true se válido, ou um array de erros se inválido.
 * @param {object} aluno - O objeto do aluno a ser validado.
 * @param {boolean} isNew - Indica se é uma validação para criação (verifica CPF duplicado).
 * @returns {true|string[]} - true se válido, array de mensagens de erro caso contrário.
 */
function validarAluno(aluno, isNew = false) {
  const errors = [];
  const { nome, cpf, cep, uf, rua, numero, complemento } = aluno;

  // nome: obrigatório (string não vazia)
  if (!nome || typeof nome !== 'string' || nome.trim().length === 0) {
    errors.push("Nome é obrigatório.");
  }

  // cpf: obrigatório (exatamente 11 caracteres numéricos)
  if (!cpf || typeof cpf !== 'string' || !/^\d{11}$/.test(cpf)) {
    errors.push("CPF é obrigatório e deve ter exatamente 11 dígitos numéricos.");
  } else if (isNew && alunos.some(a => a.cpf === cpf)) {
    // 409 (Conflito) para CPF duplicado (apenas na criação)
    errors.push("CPF já cadastrado.");
    return ['CPF já cadastrado.', 409]; // Retorna 409
  }

  // cep: obrigatório (exatamente 8 caracteres numéricos)
  if (!cep || typeof cep !== 'string' || !/^\d{8}$/.test(cep)) {
    errors.push("CEP é obrigatório e deve ter exatamente 8 dígitos numéricos.");
  }

  // uf: obrigatório (2 letras)
  if (!uf || typeof uf !== 'string' || !/^[A-Z]{2}$/.test(uf.toUpperCase())) {
    errors.push("UF é obrigatório e deve ter exatamente 2 letras (ex.: SP).");
  }

  // rua: obrigatório
  if (!rua || typeof rua !== 'string' || rua.trim().length === 0) {
    errors.push("Rua é obrigatória.");
  }

  // numero: obrigatório (numérico)
  if (numero === undefined || typeof numero !== 'number' || isNaN(numero) || numero <= 0) {
    errors.push("Número é obrigatório e deve ser um valor numérico positivo.");
  }

  // complemento: opcional (não valida)

  return errors.length > 0 ? errors : true;
}


// --- Rotas da API ---

/**
 * 🚦 GET /alunos
 * Lista todos os alunos.
 */
app.get('/alunos', (req, res) => {
  console.log('GET /alunos: Retornando lista de alunos.');
  return res.status(200).json(alunos);
});

/**
 * 🚦 GET /alunos/:id
 * Retorna 1 aluno pelo id.
 */
app.get('/alunos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const aluno = alunos.find(a => a.id === id);

  if (!aluno) {
    // 404 (Não encontrado) para ID inexistente
    console.log(`GET /alunos/${id}: Aluno não encontrado.`);
    return res.status(404).json({ message: "Aluno não encontrado." });
  }

  console.log(`GET /alunos/${id}: Retornando aluno ${id}.`);
  return res.status(200).json(aluno);
});

/**
 * 🚦 POST /alunos
 * Cria um novo aluno.
 */
app.post('/alunos', (req, res) => {
  const novoAluno = req.body;

  const validacaoResultado = validarAluno(novoAluno, true);

  // 400 (Bad Request) para validações
  if (Array.isArray(validacaoResultado) && validacaoResultado.length > 0) {
    const status = validacaoResultado.includes('CPF já cadastrado.') ? 409 : 400; // Tratamento do 409
    const mensagem = status === 409 ? validacaoResultado[0] : `Erros de validação: ${validacaoResultado.join(', ')}`;
    console.log(`POST /alunos: Erro de validação. Status ${status}.`);
    return res.status(status).json({ message: mensagem });
  }

  // Atribuir ID e salvar
  const alunoCompleto = {
    id: nextId++,
    ...novoAluno
  };
  alunos.push(alunoCompleto);

  console.log(`POST /alunos: Aluno ${alunoCompleto.id} criado com sucesso.`);
  return res.status(201).json(alunoCompleto); // 201 Created
});

/**
 * 🚦 PUT /alunos/:id
 * Atualiza os dados do aluno.
 */
app.put('/alunos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const novosDados = req.body;

  const alunoIndex = alunos.findIndex(a => a.id === id);

  if (alunoIndex === -1) {
    // 404 (Não encontrado) para ID inexistente
    console.log(`PUT /alunos/${id}: Aluno não encontrado.`);
    return res.status(404).json({ message: "Aluno não encontrado." });
  }

  const alunoExistente = alunos[alunoIndex];

  // Apenas validar os campos que estão sendo atualizados, mas forçar a verificação de CPF.
  // Criamos um objeto temporário para validar, priorizando o CPF existente se não for alterado
  const alunoParaValidar = {
    ...alunoExistente, // Mantém dados existentes (incluindo CPF)
    ...novosDados,     // Sobrescreve com novos dados
    id: id             // Garante que o ID não seja alterado (embora não validemos o ID)
  };

  // Na atualização, não verificamos CPF duplicado em relação aos outros,
  // apenas a validade do CPF, pois ele deve ser único para aquele registro.
  const validacaoResultado = validarAluno(alunoParaValidar, false);
  
  // O CPF não pode ser alterado para um CPF que já existe em OUTRO aluno
  if(novosDados.cpf && novosDados.cpf !== alunoExistente.cpf && alunos.some((a, index) => a.cpf === novosDados.cpf && index !== alunoIndex)) {
      console.log(`PUT /alunos/${id}: Conflito de CPF com outro aluno.`);
      return res.status(409).json({ message: "CPF já cadastrado em outro aluno." });
  }


  // 400 (Bad Request) para validações
  if (Array.isArray(validacaoResultado) && validacaoResultado.length > 0) {
      // Filtrar a mensagem de 409 (se tiver) pois o tratamento de 409 na função validarAluno é para POST.
      // Aqui, o 409 deve ser tratado se o CPF for alterado para um CPF existente em OUTRO aluno.
      const errosFiltrados = validacaoResultado.filter(e => e !== 'CPF já cadastrado.');
      
      if(errosFiltrados.length > 0) {
        console.log(`PUT /alunos/${id}: Erro de validação. Status 400.`);
        return res.status(400).json({ message: `Erros de validação: ${errosFiltrados.join(', ')}` });
      }
  }

  // Atualizar o aluno no array
  alunos[alunoIndex] = alunoParaValidar;
  
  console.log(`PUT /alunos/${id}: Aluno ${id} atualizado com sucesso.`);
  return res.status(200).json(alunos[alunoIndex]);
});

/**
 * 🚦 DELETE /alunos/:id
 * Remover o aluno pelo id.
 */
app.delete('/alunos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const alunoIndex = alunos.findIndex(a => a.id === id);

  if (alunoIndex === -1) {
    // 404 (Não encontrado) para ID inexistente
    console.log(`DELETE /alunos/${id}: Aluno não encontrado.`);
    return res.status(404).json({ message: "Aluno não encontrado." });
  }

  // Remover o aluno do array
  alunos.splice(alunoIndex, 1);

  console.log(`DELETE /alunos/${id}: Aluno ${id} removido com sucesso.`);
  return res.status(204).send(); // 204 No Content para deleção bem sucedida
});


// --- Inicialização do Servidor ---
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`Endpoint de alunos: http://localhost:${PORT}/alunos`);
});