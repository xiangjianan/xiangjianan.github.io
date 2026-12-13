import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import IndexDrawer from '../components/IndexDrawer.vue'
import { setLocale } from '../data/locale'
import { REPOSITORIES } from '../data/site'

describe('project index', () => {
  let drawer
  let opener

  beforeEach(() => {
    setLocale('en')
    opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    drawer = mount(IndexDrawer, { attachTo: document.body, props: { open: true } })
  })

  afterEach(() => {
    drawer.unmount()
    opener.remove()
    setLocale('en')
  })

  it('focuses the dialog, dismisses on Escape and restores the opener and page scrolling', async () => {
    expect(drawer.get('dialog').element.open).toBe(true)
    expect(document.activeElement).toBe(drawer.get('.drawer-close').element)
    expect(document.documentElement.style.overflow).toBe('hidden')
    await drawer.get('input').trigger('keydown', { key: 'Escape' })
    expect(drawer.emitted('close')).toHaveLength(1)
    await drawer.setProps({ open: false })
    expect(document.activeElement).toBe(opener)
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('accepts native cancel and backdrop clicks, ignoring clicks within the panel', async () => {
    await drawer.get('.drawer').trigger('click')
    expect(drawer.emitted('close')).toBeUndefined()
    await drawer.get('dialog').trigger('click')
    await drawer.get('dialog').trigger('cancel')
    expect(drawer.emitted('close')).toHaveLength(2)
  })

  it('combines category and search, resets the list position and recovers from no matches', async () => {
    const list = drawer.get('.drawer-list').element
    const search = drawer.get('input')
    list.scrollTop = 450
    await search.setValue('  Mini Desk  ')
    expect(list.scrollTop).toBe(0)
    expect(drawer.findAll('.drawer-name').map((el) => el.text())).toEqual(['minidesk', 'minidesk-ios'])
    await search.setValue('MINIDESK iOS')
    expect(drawer.get('.drawer-name').text()).toBe('minidesk-ios')
    await search.setValue('广播')
    expect(drawer.get('.drawer-name').text()).toBe('fm')

    await search.setValue('')
    list.scrollTop = 300
    const games = drawer.findAll('.drawer-filters button').find((el) => el.text() === 'Games')
    await games.trigger('click')
    expect(list.scrollTop).toBe(0)
    await search.setValue('radio stations')
    expect(drawer.findAll('.drawer-row')).toHaveLength(0)
    await drawer.get('.drawer-empty button').trigger('click')
    expect(search.element.value).toBe('')
    expect(document.activeElement).toBe(search.element)
    expect(drawer.findAll('.drawer-row')).toHaveLength(REPOSITORIES.length)
  })

  it('provides one link per destination and localizes their accessible names', async () => {
    setLocale('zh')
    await nextTick()
    expect(drawer.get('h2').text()).toBe('作品目录')
    for (const row of drawer.findAll('.drawer-row')) {
      const name = row.get('.drawer-name').text()
      const item = REPOSITORIES.find((project) => project.name === name)
      const links = row.findAll('a')
      expect(links.map((a) => a.attributes('href'))).toEqual([item.liveUrl, item.href].filter(Boolean))
      expect(links.at(-1).attributes('aria-label')).toBe(`查看 ${name} 源码`)
      if (item.liveUrl) expect(links[0].attributes('aria-label')).toBe(`访问 ${name}`)
    }
  })
})
