// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import en from '@/i18n/en.json'
import BlockRenderer from './BlockRenderer.vue'

const quizBlock = {
  order: 3,
  type: 'quiz',
  body: {
    question: 'Which is the first pillar?',
    options: ['Prayer', 'Zakat', 'Fasting', 'Hajj'],
    explanation: 'Shahada comes first.',
  },
}

function emptyQuiz() {
  return { answers: {}, pending: {}, errors: {} }
}

function mountQuiz(quiz = emptyQuiz(), canAnswer = true) {
  return mount(BlockRenderer, {
    props: { blocks: [quizBlock], quiz, canAnswer },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
    },
  })
}

describe('BlockRenderer quiz', () => {
  it('emits the chosen option and does not reveal the answer before the server replies', async () => {
    const wrapper = mountQuiz()
    const options = wrapper.findAll('button')

    expect(options).toHaveLength(4)
    expect(wrapper.text()).not.toContain('Correct')
    expect(wrapper.find('[role="status"]').text()).toBe('')

    await options[1].trigger('click')

    expect(wrapper.emitted('quiz-answer')).toEqual([[{ blockOrder: 3, selectedIndex: 1 }]])
  })

  it('shows right or wrong from the server result, not from the block body', async () => {
    const quiz = emptyQuiz()
    quiz.answers[3] = { selected_index: 0, is_correct: false, correct_index: 2 }
    const wrapper = mountQuiz(quiz)
    const options = wrapper.findAll('button')

    expect(options[0].classes()).toContain('border-danger')
    expect(options[2].classes()).toContain('border-heading')
    expect(wrapper.find('[role="status"]').text()).toContain('Not quite')
    expect(wrapper.text()).toContain('Shahada comes first.')
  })

  it('announces a correct answer through the live region', () => {
    const quiz = emptyQuiz()
    quiz.answers[3] = { selected_index: 2, is_correct: true, correct_index: 2 }
    const wrapper = mountQuiz(quiz)
    const status = wrapper.find('[role="status"]')

    expect(status.attributes('aria-live')).toBe('polite')
    expect(status.text()).toContain('Correct')
  })

  it('locks every option once an answer is recorded', async () => {
    const quiz = emptyQuiz()
    quiz.answers[3] = { selected_index: 2, is_correct: true, correct_index: 2 }
    const wrapper = mountQuiz(quiz)

    for (const option of wrapper.findAll('button')) {
      expect(option.attributes('disabled')).toBeDefined()
    }
    await wrapper.findAll('button')[0].trigger('click')
    expect(wrapper.emitted('quiz-answer')).toBeUndefined()
  })

  it('shows a saving message and blocks a second click while the answer is in flight', async () => {
    const quiz = emptyQuiz()
    quiz.pending[3] = true
    const wrapper = mountQuiz(quiz)

    expect(wrapper.find('[role="status"]').text()).toContain('Saving your answer')
    expect(wrapper.findAll('button')[0].attributes('disabled')).toBeDefined()
  })

  it('shows a save error and re-enables the options so the learner can retry', () => {
    const quiz = emptyQuiz()
    quiz.errors[3] = true
    const wrapper = mountQuiz(quiz)

    expect(wrapper.find('[role="status"]').text()).toContain('Could not save your answer')
    expect(wrapper.findAll('button')[0].attributes('disabled')).toBeUndefined()
  })

  it('asks signed-out visitors to log in and does not emit an answer', async () => {
    const wrapper = mountQuiz(emptyQuiz(), false)

    expect(wrapper.find('[role="status"]').text()).toContain('Log in to check your answer.')
    await wrapper.findAll('button')[0].trigger('click')
    expect(wrapper.emitted('quiz-answer')).toBeUndefined()
  })
})

const AUDIO_BLOCK = {
  order: 2,
  type: 'audio',
  body: { url: 'https://cdn.example.test/one.mp3', speaker: 'Sheikh Abu Hashim', caption: 'Lecture one' },
}

function placeholderBlock(text) {
  return { order: 1, type: 'text', body: { text } }
}

function mountBlocks(blocks, lessonTitle = 'Swala') {
  return mount(BlockRenderer, {
    props: { blocks, lessonTitle },
    global: {
      plugins: [
        createPinia(),
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
      ],
    },
  })
}

describe('BlockRenderer speaker line', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('hides the importer placeholder for this title and speaker, and keeps the audio', () => {
    const wrapper = mountBlocks([
      placeholderBlock('Sikiliza somo la Swala. Mhutubu: Sheikh Abu Hashim.'),
      AUDIO_BLOCK,
    ])

    expect(wrapper.text()).not.toContain('Sikiliza somo la')
    expect(wrapper.text()).toContain('Lecture one')
    expect(wrapper.text()).toContain('Sheikh Abu Hashim')
  })

  it.each([
    ['a different lesson title', 'Sikiliza somo la Saumu. Mhutubu: Sheikh Abu Hashim.'],
    ['an extra sentence', 'Sikiliza somo la Swala. Mhutubu: Sheikh Abu Hashim. Karibu sana.'],
    ['a different speaker', 'Sikiliza somo la Swala. Mhutubu: Sheikh Other.'],
    ['a missing full stop', 'Sikiliza somo la Swala. Mhutubu: Sheikh Abu Hashim'],
  ])('keeps a near-miss placeholder with %s', (_, text) => {
    const wrapper = mountBlocks([placeholderBlock(text), AUDIO_BLOCK])

    expect(wrapper.text()).toContain(text)
  })

  it('hides the placeholder on an anonymous lesson with no audio block, since the line names the speaker', () => {
    const wrapper = mountBlocks([placeholderBlock('Sikiliza somo la Swala. Mhutubu: Sheikh Abu Hashim.')])

    expect(wrapper.text()).not.toContain('Sikiliza somo la')
  })

  it('keeps a near-miss placeholder with an extra sentence when there is no audio block', () => {
    const text = 'Sikiliza somo la Swala. Mhutubu: Sheikh Abu Hashim. Karibu sana.'
    const wrapper = mountBlocks([placeholderBlock(text)])

    expect(wrapper.text()).toContain(text)
  })
})
