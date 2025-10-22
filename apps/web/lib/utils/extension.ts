'use client'
const isDev = process.env.NODE_ENV === 'development'
export type PushToExtensionPayload = {
  type: string
  [key: string]: any
}

export type PushToExtensionResult = {
  status: 'success' | 'error'
  data: any
}

export async function checkExtensionConnection({
  extensionId,
}: {
  extensionId: string
}): Promise<{ status: 'success' | 'error'; message?: string }> {
  return new Promise(resolve => {
    try {
      console.log('🔍 확장프로그램 연결 상태 확인 중...', extensionId)

      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
        console.log('❌ Chrome runtime API 사용 불가')
        resolve({ status: 'error', message: 'Chrome runtime API를 사용할 수 없습니다.' })
        return
      }

      // 간단한 PING 메시지로 연결 테스트
      chrome.runtime.sendMessage(extensionId, { type: 'PING' }, response => {
        const lastError = chrome.runtime.lastError

        if (lastError) {
          console.log('❌ 확장프로그램 연결 실패:', lastError.message)
          resolve({ status: 'error', message: lastError.message })
          return
        }

        if (response && response.ok) {
          console.log('✅ 확장프로그램 연결 성공')
          resolve({ status: 'success', message: '확장프로그램이 정상적으로 연결되었습니다.' })
        } else {
          console.log('❌ 확장프로그램 응답 없음')
          resolve({ status: 'error', message: '확장프로그램에서 응답을 받지 못했습니다.' })
        }
      })
    } catch (error) {
      console.log('❌ 연결 확인 중 오류:', error)
      resolve({ status: 'error', message: `연결 확인 중 오류가 발생했습니다: ${error}` })
    }
  })
}

export async function pushToExtension({
  extensionId,
  payload,
}: {
  extensionId: string
  payload: PushToExtensionPayload
}): Promise<PushToExtensionResult> {
  return new Promise(resolve => {
    try {
      // Guard: chrome runtime API is not available on normal web pages
      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
        console.log('❌ Chrome runtime API 사용 불가')
        resolve({ status: 'error', data: null })
        return
      }

      console.log('📤 확장프로그램에 메시지 전송:', payload)
      chrome.runtime.sendMessage(extensionId, payload, (res: any) => {
        const lastError = chrome.runtime.lastError
        if (lastError) {
          console.log('❌ 확장프로그램 메시지 전송 실패:', lastError.message)
          resolve({ status: 'error', data: { error: lastError.message } })
          return
        }
        console.log('📥 확장프로그램 응답:', res)
        resolve(res || { status: 'error', data: null })
      })
    } catch (error) {
      console.log('❌ pushToExtension 오류:', error)
      resolve({ status: 'error', data: { error: String(error) } })
    }
  })
}

export async function openOffscreenWindowExt({
  extensionId,
  targetUrl,
}: {
  extensionId: string
  targetUrl: string
}): Promise<PushToExtensionResult> {
  if (isDev) {
    window.open(targetUrl, '_blank', 'noopener,noreferrer')
    return { status: 'success', data: null }
  } else {
    return await pushToExtension({ extensionId, payload: { type: 'RUN_HIDDEN_TASK', payload: { targetUrl } } })
  }
}

export async function wingSearchViaExtension({
  extensionId,
  keyword,
  searchPage = 0,
  searchOrder = 'DEFAULT',
  sortType = 'DEFAULT',
  excludedProductIds = [],
}: {
  extensionId: string
  keyword: string
  searchPage?: number
  searchOrder?: string
  sortType?: string
  excludedProductIds?: string[]
}) {
  return await pushToExtension({
    extensionId,
    payload: {
      type: 'WING_SEARCH',
      payload: { keyword, searchPage, searchOrder, sortType, excludedProductIds },
    },
  })
}

export async function wingProductItemsViaExtension({
  extensionId,
  productId,
  itemId,
  categoryId,
  allowSingleProduct = true,
  targetTabUrl,
  productName,
  vendorItemId,
}: {
  extensionId: string
  productId: number
  itemId: number
  categoryId: number
  allowSingleProduct?: boolean
  targetTabUrl?: string
  productName?: string
  vendorItemId?: number
}) {
  return await pushToExtension({
    extensionId,
    payload: {
      type: 'WING_PRODUCT_ITEMS',
      payload: { productId, itemId, categoryId, allowSingleProduct, targetTabUrl, productName, vendorItemId },
    },
  })
}

/**
 * 확장 프로그램 스토리지에서 최신 productId를 가져옵니다
 */
export async function getLatestProductIdFromExtension({
  extensionId,
}: {
  extensionId: string
}): Promise<{ status: 'success' | 'error'; productId?: string }> {
  return new Promise(resolve => {
    try {
      console.log('🔍 getLatestProductIdFromExtension 시작')
      console.log('📤 extensionId:', extensionId)

      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
        console.log('❌ Chrome runtime not available')
        resolve({ status: 'error' })
        return
      }

      console.log('📤 확장 프로그램에 메시지 전송:', { type: 'GET_LATEST_PRODUCT_ID' })
      chrome.runtime.sendMessage(extensionId, { type: 'GET_LATEST_PRODUCT_ID' }, (res: any) => {
        console.log('📥 확장 프로그램 응답:', res)

        if (res?.status === 'success' && res?.productId) {
          console.log('✅ productId 성공적으로 받음:', res.productId)
          resolve({ status: 'success', productId: res.productId })
        } else {
          console.log('❌ productId 받기 실패:', res)
          resolve({ status: 'error' })
        }
      })
    } catch (error) {
      console.log('❌ getLatestProductIdFromExtension 오류:', error)
      resolve({ status: 'error' })
    }
  })
}

/**
 * 확장 프로그램 스토리지에서 productId를 삭제합니다
 */
export async function clearLatestProductIdFromExtension({
  extensionId,
}: {
  extensionId: string
}): Promise<{ status: 'success' | 'error' }> {
  return new Promise(resolve => {
    try {
      console.log('🗑️ clearLatestProductIdFromExtension 시작')
      console.log('📤 extensionId:', extensionId)

      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
        console.log('❌ Chrome runtime not available')
        resolve({ status: 'error' })
        return
      }

      console.log('📤 확장 프로그램에 메시지 전송:', { type: 'CLEAR_LATEST_PRODUCT_ID' })
      chrome.runtime.sendMessage(extensionId, { type: 'CLEAR_LATEST_PRODUCT_ID' }, (res: any) => {
        console.log('📥 확장 프로그램 응답:', res)
        resolve(res || { status: 'error' })
      })
    } catch (error) {
      console.log('❌ clearLatestProductIdFromExtension 오류:', error)
      resolve({ status: 'error' })
    }
  })
}
