import React from 'react'
import Bing from '@lobehub/icons/es/Bing/components/Color'
import Claude from '@lobehub/icons/es/Claude/components/Mono'
import DeepSeek from '@lobehub/icons/es/DeepSeek/components/Color'
import Doubao from '@lobehub/icons/es/Doubao/components/Color'
import Gemini from '@lobehub/icons/es/Gemini/components/Color'
import Mistral from '@lobehub/icons/es/Mistral/components/Color'
import Moonshot from '@lobehub/icons/es/Moonshot/components/Mono'
import Ollama from '@lobehub/icons/es/Ollama/components/Mono'
import OpenAI from '@lobehub/icons/es/OpenAI/components/Mono'
import Qwen from '@lobehub/icons/es/Qwen/components/Color'
import XAI from '@lobehub/icons/es/XAI/components/Mono'
import Zhipu from '@lobehub/icons/es/Zhipu/components/Color'

import chromeIconUrl from 'data-base64:~assets/brands/chrome.png'
import deeplIconUrl from 'data-base64:~assets/brands/deepl.png'
import edgeIconUrl from 'data-base64:~assets/brands/edge.png'
import firefoxIconUrl from 'data-base64:~assets/brands/firefox.png'
import googleIconUrl from 'data-base64:~assets/brands/google.png'
import yandexIconUrl from 'data-base64:~assets/brands/yandex.png'

import { getProviderOption } from '~lib/constants/customEngines'
import UiIcon from './Icon'

interface BrandBadgeIconProps {
  brand: string
  size?: number
  fallbackText?: string
}

type IconComponent = React.ComponentType<{
  size?: string | number
  color?: string
  title?: string
}>

const imageIconMap: Record<string, string> = {
  google: googleIconUrl,
  deepl: deeplIconUrl,
  yandex: yandexIconUrl,
  edge: edgeIconUrl,
  chrome: chromeIconUrl,
  firefox: firefoxIconUrl,
}

const iconMap: Record<string, IconComponent> = {
  bing: Bing,
  openai: OpenAI,
  anthropic: Claude,
  gemini: Gemini,
  deepseek: DeepSeek,
  moonshot: Moonshot,
  qwen: Qwen,
  mistral: Mistral,
  xai: XAI,
  ollama: Ollama,
  doubao: Doubao,
  zhipu: Zhipu,
}

const BrandBadgeIcon: React.FC<BrandBadgeIconProps> = ({
  brand,
  size = 18,
  fallbackText,
}) => {
  const imageSrc = imageIconMap[brand]

  if (imageSrc) {
    return (
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: size,
          height: size,
          flexShrink: 0,
        }}
      >
        <img
          src={imageSrc}
          alt=""
          width={size}
          height={size}
          style={{
            width: size,
            height: size,
            display: 'block',
            objectFit: 'contain',
            filter:
              brand === 'deepl'
                ? 'drop-shadow(0 0 1px rgba(255, 255, 255, 0.55))'
                : undefined,
          }}
        />
      </span>
    )
  }

  if (brand === 'browser' || brand === 'local') {
    return (
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: size,
          height: size,
          flexShrink: 0,
        }}
      >
        <UiIcon name="web" size={size} />
      </span>
    )
  }

  const Icon = iconMap[brand]

  if (Icon) {
    return (
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: size,
          height: size,
          flexShrink: 0,
        }}
      >
        <Icon size={size} title={brand} />
      </span>
    )
  }

  const provider = getProviderOption((brand || 'custom-api') as never)
  const text = fallbackText || provider.monogram || brand.slice(0, 2).toUpperCase()

  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
        flexShrink: 0,
        fontSize: Math.max(9, Math.round(size * 0.48)),
        fontWeight: 700,
        borderRadius: Math.max(6, Math.round(size * 0.32)),
        background: provider.color,
        color: '#ffffff',
      }}
    >
      {text}
    </span>
  )
}

export default BrandBadgeIcon
