Pod::Spec.new do |s|
  s.name           = 'SproutStore'
  s.version        = '1.0.0'
  s.summary        = 'The App Store subscription for Sprout Reading'
  s.description    = 'Asks the App Store on this device about one subscription. It has no server and sends nothing about a reader.'
  s.author         = 'Sprout Reading'
  s.homepage       = 'https://sproutreadingai.com'
  s.license        = 'Proprietary'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }

  s.source_files = "**/*.{h,m,mm,swift}"
end
